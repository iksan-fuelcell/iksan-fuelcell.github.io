/* =====================================================================
   앱으로 설치 (PWA): 안드로이드·PC 크롬/엣지는 바로 설치, 아이폰은 안내
   ===================================================================== */
var FIELD=window.APP_MODE==='field';   // true: 퓨얼셀 현장 앱(work.html) / false: 퓨얼셀팀 앱(index.html)
var installEvt=null;
var CHATW=/[?&]chat=1/.test(location.search); if(CHATW) document.body.classList.add('chatw');   // PC에서 앱 옆에 따로 띄운 대화창
var sharedPending=/[?&]shared=1/.test(location.search);   // 안드로이드 '공유'로 받은 사진이 있음
/* 앱(APK)으로 열었는지: 시작 주소 ?src=app 또는 앱에서 연 기록 */
/* 현장 앱은 퓨얼셀팀 앱 안에서 열릴 수도 있으므로 자기 시작 주소로 열었을 때만 '설치됨'으로 봄 */
var inApp=/[?&]src=app/.test(location.search)||(!FIELD&&/^android-app:/.test(document.referrer||'')), INAPP_KEY=FIELD?'inapp_field':'inapp';
try{ if(inApp) sessionStorage.setItem(INAPP_KEY,'1'); else inApp=sessionStorage.getItem(INAPP_KEY)==='1'; }catch(e){}
var APK_URL=FIELD?'app/fuelcell-field.apk':'app/fuelcell-team.apk', APP_NM=FIELD?'퓨얼셀 현장':'퓨얼셀팀';
function isStandalone(){ if(FIELD) return inApp; return inApp||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }
function uaHas(re){ return re.test(navigator.userAgent||''); }
function isIOS(){ return uaHas(/iphone|ipad|ipod/i)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1); }
function refreshInstall(){
  var show=!isStandalone();
  ['instLogin','instHead'].forEach(function(id){ if($(id)) $(id).classList.toggle('hidden',!show); });
}
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); installEvt=e; refreshInstall(); });
window.addEventListener('appinstalled',function(){ installEvt=null; refreshInstall(); toast('앱이 설치되었습니다.'); });
/* 안드로이드 앱 파일 받기 + 설치 순서 */
function apkSteps(url,nm){
  return '<a class="btn full" id="apkGo" href="'+url+'" download="'+nm+'.apk" style="height:52px;font-size:16px;display:flex;align-items:center;justify-content:center;text-decoration:none">'+nm+' 앱 다운로드</a>'+
      '<ol class="isteps" style="margin-top:12px"><li>내려받은 <b>'+nm+'.apk</b> 를 누릅니다. (알림창 또는 “내 파일 → 다운로드”)</li>'+
      '<li>“출처를 알 수 없는 앱” 창이 나오면 <b>설정 → 이 출처 허용</b>을 켜고 돌아와 <b>설치</b>를 누릅니다.</li>'+
      '<li>“Play 프로텍트” 경고가 나오면 <b>자세히 → 무시하고 설치</b>를 누릅니다. (사내 제작 앱에 표시되는 안내입니다)</li></ol>';
}
function doInstall(){
  var url=location.origin+location.pathname, body;
  var andr=uaHas(/Android/i)&&!uaHas(/KAKAOTALK/i);
  if(installEvt&&!andr){ installEvt.prompt(); installEvt.userChoice.then(function(){ installEvt=null; }); return; }
  /* 안드로이드: 바로 설치 + '다운로드하지 못했습니다'가 뜰 때 쓰는 방법을 함께 보여 줌 */
  var fb=uaHas(/SamsungBrowser/i)
    ? '<ol class="isteps"><li>아래쪽 <b>메뉴 ☰</b> 를 누릅니다.</li><li><b>“현재 페이지 추가” → “홈 화면”</b>을 누르고 <b>추가</b>를 누릅니다.</li></ol>'
    : '<ol class="isteps"><li>크롬 오른쪽 위 <b>⋮ 메뉴</b>를 누릅니다.</li><li><b>“홈 화면에 추가”</b>를 누르고, 고르는 창이 나오면 <b>“바로가기 만들기”</b> → <b>추가</b>를 누릅니다.</li></ol>';
  if(andr){
    body=apkSteps(APK_URL,APP_NM)+
      '<details style="margin-top:12px"><summary class="muted" style="cursor:pointer">앱 파일 설치가 막혀 있으면 (회사폰 등)</summary>'+
      (installEvt?'<button class="btn ghost full" id="instGo" style="margin-top:10px">브라우저로 설치하기</button>':'')+
      '<p class="muted" style="margin:10px 0 6px">아래처럼 <b>홈 화면에 추가</b>해도 앱처럼 쓸 수 있습니다.</p>'+fb+'</details>';
    var md=modal('<h2>앱 설치</h2><div class="istbody">'+body+'</div><div class="acts"><button class="btn ghost" data-close>닫기</button></div>');
    if($('instGo')) $('instGo').onclick=function(){ installEvt.prompt(); installEvt.userChoice.then(function(c){ if(c&&c.outcome==='accepted'){ md.close(); toast('설치를 시작합니다.'); installEvt=null; } }); };
    return;
  }
  if(uaHas(/KAKAOTALK/i)){
    body='<p>카카오톡 내 화면에서는 설치할 수 없습니다.<br><b>휴대폰 기본 인터넷(크롬·사파리)</b>으로 접속한 후 다시 시도해 주십시오.</p>'+
      '<button class="btn full" id="openExt" style="margin-top:14px">다른 브라우저로 열기</button>';
  } else if(isIOS()){
    body='<ol class="isteps"><li><b>사파리</b>로 이 홈페이지를 엽니다.</li><li>아래쪽(또는 위쪽) <b>공유 버튼</b> <span class="ikey">⬆︎</span> 을 누릅니다.</li><li><b>“홈 화면에 추가”</b>를 누르고 <b>추가</b>를 누릅니다.</li></ol><p class="muted">홈 화면에 '+APP_NM+' 아이콘이 생깁니다.</p>';
  } else if(uaHas(/SamsungBrowser/i)){
    body='<ol class="isteps"><li>아래쪽 <b>메뉴 ☰</b> 를 누릅니다.</li><li><b>“현재 페이지 추가” → “홈 화면”</b>을 누릅니다.</li></ol>';
  } else if(uaHas(/Android/i)){
    body='<ol class="isteps"><li>크롬 오른쪽 위 <b>⋮ 메뉴</b>를 누릅니다.</li><li><b>“앱 설치”</b> 또는 <b>“홈 화면에 추가”</b>를 누릅니다.</li></ol>';
  } else {
    body='<ol class="isteps"><li><b>크롬</b> 또는 <b>엣지</b>로 이 홈페이지를 엽니다.</li><li>주소창 오른쪽의 <b>설치 아이콘</b> <span class="ikey">⊕</span> 을 누르거나,<br>오른쪽 위 메뉴(⋮ 또는 …) → <b>“앱 설치” / “앱 → 이 사이트를 앱으로 설치”</b>를 누릅니다.</li><li>바탕화면과 작업 표시줄에 아이콘이 생깁니다.</li></ol>';
  }
  var mdl=modal('<h2>앱 설치</h2><div class="istbody">'+body+'</div><div class="acts"><button class="btn ghost" data-close>닫기</button></div>');
  if($('openExt')) $('openExt').onclick=function(){ location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(url); };
}
if($('instLogin')) $('instLogin').onclick=doInstall;
/* 퓨얼셀팀 앱 → 직원용 앱(퓨얼셀 현장) 다운로드 */
function getFieldApp(){
  var url=new URL('work.html',location.href).href, go2=url+'?install=1', ios=isIOS(), kakao=uaHas(/KAKAOTALK/i), alone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true, body;
  if(!kakao&&!uaHas(/Android/i)&&!(ios&&alone)){ location.href=go2; return; }
  if(kakao) body='<p>카카오톡 내 화면에서는 설치할 수 없습니다.</p><button class="btn full" id="openExt" style="margin-top:14px">다른 브라우저로 열기</button>';
  else if(ios) body='<ol class="isteps"><li>아래 버튼으로 주소를 복사합니다.</li><li><b>사파리</b>를 열어 주소창에 붙여넣습니다.</li><li><b>공유 버튼</b> <span class="ikey">⬆︎</span> → <b>“홈 화면에 추가”</b> → <b>추가</b>를 누릅니다.</li></ol><button class="btn full" id="faCp" style="margin-top:14px">주소 복사</button><p class="muted" style="margin-top:8px;overflow-wrap:anywhere">'+esc(url)+'</p>';
  else body=apkSteps('app/fuelcell-field.apk','퓨얼셀 현장')+'<p class="muted" style="margin-top:12px">앱 파일 설치가 막혀 있으면 <a href="'+esc(go2)+'">다른 방법으로 설치</a>합니다.</p>';
  modal('<h2>직원용 앱 다운로드</h2><div class="istbody">'+body+'</div><div class="acts"><button class="btn ghost" data-close>닫기</button></div>');
  if($('openExt')) $('openExt').onclick=function(){ location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(go2); };
  if($('faCp')) $('faCp').onclick=function(){ try{ navigator.clipboard.writeText(url).then(function(){ toast('주소를 복사했습니다.'); },function(){ toast('아래 주소를 길게 눌러 복사해 주십시오.'); }); }catch(e){ toast('아래 주소를 길게 눌러 복사해 주십시오.'); } };
}
/* 휴대폰 상단 아이콘 → 바로 열기 / 다운로드 선택 */
function openFieldApp(){
  var m=modal('<h2>직원용 앱</h2><p class="kinfo">재고실사 · 자재 찾기 · 현장 등록 · 자료실</p><div class="acts"><button class="btn ghost" id="faGet">다운로드</button><a class="btn" id="faOpen" href="work.html">바로 열기</a></div>');
  $('faGet').onclick=function(){ m.close(); getFieldApp(); };
}
/* 직원용 앱 다운로드 버튼으로 들어온 경우: 설치 안내를 바로 표시 */
if(FIELD&&/[?&]install=1/.test(location.search)){ try{ history.replaceState(history.state,'','work.html'+location.hash); }catch(e){}
  setTimeout(function(){ if(isIOS()||uaHas(/Android|KAKAOTALK/i)) return doInstall();
    var m=modal('<h2>퓨얼셀 현장 앱 설치</h2><p class="kinfo">설치하면 바탕화면에 아이콘이 생깁니다. 사번과 비밀번호는 퓨얼셀팀과 같습니다.</p><div class="acts"><button class="btn ghost" data-close>닫기</button><button class="btn" id="faDo">설치</button></div>');
    $('faDo').onclick=function(){ m.close(); doInstall(); }; },300); }
refreshInstall();
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')) navigator.serviceWorker.register('sw.js').catch(function(){});

/* =====================================================================
   서버 호출: config.js 의 API_URL(Apps Script)로 요청
   ===================================================================== */
var API_URL = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || '';
function call(fn){
  var keep=fn==='saveCsa'||fn==='saveCsaAll';   // 앱을 닫아도 보내던 저장은 끝까지 보냄
  var args=[].slice.call(arguments,1);
  if(window.SAMPLE) return SAMPLE.call(fn,args);   // 예시 화면(sample.html): 서버에 연결하지 않음
  if(!API_URL) return Promise.reject(new Error('config.js 의 API_URL 이 비어 있습니다.'));
  /* 신호가 약하면 답이 끝없이 안 올 수 있음: 자료 받기와 CSA 저장은 45초 뒤 끊고 다시 시도하게 함 */
  var ac=/^(get|saveCsa|saveStock)/.test(fn)&&window.AbortController?new AbortController():null, tm=ac&&setTimeout(function(){ ac.abort(); },45000), end=function(){ clearTimeout(tm); };
  var p=fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:fn,args:args}),keepalive:keep,signal:ac?ac.signal:undefined})
    .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }); p.then(end,end); return p;
}

/* =====================================================================
   상태 / 공통
   ===================================================================== */
var kxOpen=null, kxTab='chart';
var TOKEN_KEY='team_site_token', token=null, D=null, route='home', kpiMonth=null, kpiCat='all', noticeOpen=null, adminTab='users', adminData=null, postFilter='전체', openPost=null;
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function store(){ if(window.SAMPLE) return SAMPLE.store; try{return window.localStorage;}catch(e){return null;}}
/* '로그인 상태 유지'를 안 골라도 새로고침에는 로그인이 유지되도록 (창/탭을 닫으면 사라짐) */
function sstore(){ if(window.SAMPLE) return SAMPLE.sstore; try{return window.sessionStorage;}catch(e){return null;}}
/* 인터넷이 끊겨 실패했는데 따로 처리하지 않은 곳: 안내하고, 눌러서 멈춘 단추를 다시 누를 수 있게 함 */
var offBtn=[], offAt=0;
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('button'), t=b&&b.innerHTML; if(b&&!b.disabled) setTimeout(function(){ if(b.disabled&&b.isConnected){ offBtn=offBtn.filter(function(x){ return x[0].isConnected&&x[0].disabled&&x[0]!==b; }); offBtn.push([b,t]); } },0); },true);
window.addEventListener('unhandledrejection',function(e){
  var r=e.reason||{}, m=String(r.message||r); if(!(r.name==='AbortError'||/^HTTP \d/.test(m)||(r.name==='TypeError'&&/fetch|network|load failed/i.test(m)))) return;
  e.preventDefault(); loading(false); offBtn.forEach(function(x){ if(x[0].isConnected&&x[0].disabled){ x[0].disabled=false; x[0].innerHTML=x[1]; } }); offBtn=[];
  if(Date.now()-offAt>3000){ offAt=Date.now(); toast('인터넷 연결을 확인한 뒤 다시 눌러 주십시오.'); }
});
function loading(on){$('loading').classList.toggle('hidden',!on);}
function toast(msg){var t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);setTimeout(function(){t.remove();},2200);}
function fmtNum(v,unit){ if(v==null) return '-'; var d=(unit==='%'||Math.abs(v)<10&&v%1)?1:0; return Number(v).toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:v%1?d:0}); }
function sloganHtml(s){ s=esc(s||''); var i=s.indexOf('함께'); if(i<0) return s.replace(', ',',<br>');
  var a=s.slice(0,i).trim(), b=s.slice(i+2).trim(); return (a?a+'<br>':'')+'<span class="hand">함께</span> '+b; }
/* 회사 이름: 시트 [팀소개] '회사명'을 쓰고, 비어 있거나 옛 이름이면 새 이름으로 */
var CO='(주)광진티엘에스';
function setCompany(c){ c=String(c||'').trim(); if(c&&!/BTX/i.test(c)) CO=c; }
/* ---------- 첫 화면 ---------- */
call('getBrand').then(function(b){
  document.title=CHATW?'대화':(b.team||'퓨얼셀팀')+(FIELD?' 현장':'');
  setCompany(b.company);
  $('loginTag').textContent=b.team||'';
  $('loginLogo').innerHTML='<img src="logo.svg" alt="'+esc(CO)+'">';
  $('loginTeam').textContent=(b.team||'')+(FIELD?' 현장':''); $('cpY').textContent=new Date().getFullYear();
  $('loginSlogan').innerHTML=sloganHtml(b.slogan);
  if(b.heroImage){ $('loginHero').style.backgroundImage='url("'+encodeURI(b.heroImage)+'")'; $('loginHero').classList.add('photo'); }
  if(!b.allowGuest&&$('guestBtn')) $('guestBtn').classList.add('hidden');
  if(b.allowSignup) $('signupBtn').classList.remove('hidden');
}).catch(function(){});
$('signupBtn').addEventListener('click',openSignup);
var lastPw='';
$('loginForm').addEventListener('submit',function(e){
  e.preventDefault();
  var s=$('sabun').value.trim(), p=$('pw').value, keep=$('keep').checked;
  if(!s||!p){$('err').textContent='사번과 비밀번호를 입력해 주십시오.';return;}
  $('loginBtn').disabled=true; $('err').textContent='';
  call('login',s,p,keep).then(function(r){
    $('loginBtn').disabled=false;
    if(!r.ok){$('err').textContent=r.message;return;}
    token=r.token; var st=store(), ss=sstore(); if(st){ keep?st.setItem(TOKEN_KEY,token):st.removeItem(TOKEN_KEY); } if(ss) ss.setItem(TOKEN_KEY,token);
    lastPw=p; $('pw').value='';
    if(r.mustChange) openPwChange(true); else { lastPw=''; clearShell(); enter(); }
  }).catch(function(){$('loginBtn').disabled=false;$('err').textContent='서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.';});
});

if($('guestBtn')) $('guestBtn').addEventListener('click',function(){token='guest'; var ss=sstore(); if(ss) ss.setItem(TOKEN_KEY,'guest'); enter();});
/* 앱 열기: 지난번 화면을 먼저 보여 주고, 새 자료는 뒤에서 받아 바꿈.
   · 전화번호, 건의함 글, 활동기록, 월간 의견, 내 이메일, 시트 주소는 휴대폰에 보관하지 않음
   · '로그인 상태 유지'를 고른 경우만 앱을 닫아도 남고, 로그아웃하거나 로그인이 만료되면 지움 */
var SHELL_KEY=FIELD?'field_last':'team_last', siteSeq=0;
function shellBox(){ var st=store(); return st&&token&&st.getItem(TOKEN_KEY)===token?st:sstore(); }
function shellPack(){
  var o={}; for(var k in D) if(['posts','activity','notes','me','sheetUrl','pendingUsers','cached','failed'].indexOf(k)<0) o[k]=D[k];
  if(o.org) o.org=o.org.map(function(x){ var y={}; for(var k in x) y[k]=k==='phone'?'':x[k]; return y; });
  return JSON.stringify(o);
}
function saveShell(){ if(D&&D.preview) return ''; var t=''; try{ t=shellPack(); shellBox().setItem(SHELL_KEY,JSON.stringify({at:Date.now(),d:t})); }catch(e){ clearShell(); } return t; }
function clearShell(){ [store(),sstore()].forEach(function(b){ try{ ['field_last','team_last','work_shell','csa_last'].forEach(function(k){ b.removeItem(k); }); }catch(e){} }); }
function loadShell(){ try{ var x=JSON.parse(shellBox().getItem(SHELL_KEY)||'null'); if(!x||Date.now()-x.at>14*864e5) return null; var d=JSON.parse(x.d); return d&&d.user&&d.user.perms&&d.config?{t:x.d,d:d}:null; }catch(e){ return null; } }
/* 새로고침해도 보던 자리 그대로: 화면을 떠날 때 보던 창고, 탭, 날짜, 위치를 적어 두고 새로고침일 때만 되돌림 (탭을 닫으면 사라짐) */
var VIEW_KEY=FIELD?'field_view':'team_view', viewOld=null, viewT=null, fullRe=false, xRe=false;
function viewSave(){
  var b=sstore(); if(!b) return;
  try{ if(!D||!token||$('appView').classList.contains('hidden')){ b.removeItem(VIEW_KEY); return; }
    b.setItem(VIEW_KEY,JSON.stringify({r:route,y:Math.round(window.scrollY),nav:bkNav,v:[csArea,csTab,csSt,csDay,/^new_/.test(hzOpen||'')?null:hzOpen,hzT,hzF,fkTab,fkYm,libOpen,libCat,stkTab,stkF,stkPast?stkPastId:null,kpiMonth,kpiCat,kxOpen,kxTab,calY,calM,calSel,adminTab,noticeOpen,postFilter,openPost,prMonth,repOpt,libQ,ptQ,ptF,stkQ,stkAF,stkMax,stkA,hzMax,ptMax,csQ,/^new_/.test(csMv||'')?null:csMv,csFull,ndOpen,xOpen&&!!$('xPanel'),xView]})); }catch(e){}
}
function viewTake(){
  var b=sstore(), x=null, n; try{ x=JSON.parse(b.getItem(VIEW_KEY)||'null'); b.removeItem(VIEW_KEY); n=performance.getEntriesByType('navigation')[0]; }catch(e){}
  viewOld=x&&x.v&&(document.wasDiscarded||n&&n.type==='reload')?x:null;
}
function viewBack(first){
  var x=viewOld, v; viewOld=null; if(!x||x.r!==first) return; v=x.v; bkNav=x.nav||[];
  csArea=v[0]; csTab=v[1]; csSt=v[2]; csDay=v[3]; hzRe=v[4]; hzT=v[5]; hzF=v[6]; fkTab=v[7]; fkYm=v[8]; libOpen=v[9]; libCat=v[10]; stkTab=v[11]; stkF=v[12]; stkRe=v[13]; kpiMonth=v[14]; kpiCat=v[15]; kxOpen=v[16]; kxTab=v[17]; calY=v[18]; calM=v[19]; calSel=v[20]; adminTab=v[21]; noticeOpen=v[22]; postFilter=v[23]; openPost=v[24]; prMonth=v[25]; repOpt=v[26]; libQ=v[27]; ptQ=v[28]; ptF=v[29]; stkQ=v[30]; stkAF=v[31]; stkMax=v[32]; stkA=v[33]; hzMax=v[34]; ptMax=v[35]; csQ=v[36]; csMv=v[37]; fullRe=v[38]; ndOpen=v[39]; xRe=v[40]; xView=v[41];
  /* 자료가 와서 화면이 길어지면 보던 위치로. 그 전에 손을 대면 그만둠 */
  if(x.y>0){ var n=0, off=function(){ clearInterval(viewT); ['touchstart','wheel','keydown','mousedown'].forEach(function(e){ window.removeEventListener(e,off,true); }); }; ['touchstart','wheel','keydown','mousedown'].forEach(function(e){ window.addEventListener(e,off,true); });
    viewT=setInterval(function(){ if(++n>80||route!==first){ off(); return; } if(document.documentElement.scrollHeight-window.innerHeight>=x.y-2){ window.scrollTo(0,x.y); off(); } },100); }
}
window.addEventListener('pagehide',viewSave);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden') viewSave(); });
function enter(){
  var sh=loadShell(), mine=token, q=++siteSeq, first=location.hash.slice(1)||'home';
  bkNav=[]; viewBack(first);
  if(sh){ D=sh.d; D.posts=null; D.activity=null; D.cached=true; showApp(); go(first,true); if(CHATW) xBoot(); }
  else loading(true);
  call('getSiteData',token,FIELD?'field':'team').then(function(r){
    if(token!==mine) return; if(!sh) loading(false);
    if(q!==siteSeq) return;   // 그사이 등록·수정으로 더 새 자료를 받음
    if(!r.ok&&r.mustChange){ D=null; clearShell(); showLogin(); openPwChange(true); return; }
    if(!r.ok){ if(r.expired!==true&&D) { siteFail(); return; } var st=store(), ss=sstore(); clearShell(); if(st) st.removeItem(TOKEN_KEY); if(ss) ss.removeItem(TOKEN_KEY); token=null; D=null; document.querySelectorAll('.modal').forEach(function(m){ m.remove(); }); showLogin('로그인이 만료되었습니다. 다시 로그인해 주십시오.'); return; }
    var lm=D&&D.kpi?latestMonth():null; D=compat(r); if(kpiMonth===lm) kpiMonth=null;   // 직접 고른 달이 아니면 새 자료의 마지막 달로
    var t=saveShell(); showApp();
    if(!sh) go(first,true); else siteFresh(t===sh.t);
    if(/[?&]kpi=sample\b/.test(location.search)&&can('report')&&D.kpiUpload){ try{ history.replaceState(history.state,'',location.pathname+location.hash); }catch(e){} kuSample(); }   // 예시 화면 바로 열기 (관리자)
    xBoot(); bgLoad(); csQLoad(); bkDay=ymd(new Date()); if(r.bk) bkGo();
  }).catch(function(e){ if(token!==mine||q!==siteSeq) return; if(!sh) loading(false); console.error(e);
    if(D) siteFail(); else showLogin('자료를 불러오지 못했습니다. 잠시 후 다시 시도해 주십시오.'); });
}
/* 하루 한 번 자료 백업: 화면이 다 뜬 뒤 서버에 알리기만 함. 앱을 켜 둔 채 날이 바뀐 것도 챙김 */
var bkDay='';
function bkGo(){ var tk=token; setTimeout(function(){ if(token===tk&&D) call('backupDaily',tk).catch(function(){}); },6000); }
document.addEventListener('visibilitychange',function(){ if(document.visibilityState!=='visible'||!D||!bkDay||token==='guest') return; var d=ymd(new Date()); if(d!==bkDay){ bkDay=d; bkGo(); } });
function siteFail(){ D.failed=true; if(route==='home'||route==='voice') go(route,true); toast('새 자료를 받지 못해 지난번 자료를 표시합니다.'); }
/* 새 자료 도착: 바뀐 것이 있을 때만, 보던 위치 그대로 다시 그림 */
function siteFresh(same){
  var a=document.activeElement, typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&$('main').contains(a), ok=route==='home'||MENU.some(function(m){ return m[0]===route; })||route==='report';
  if(ok&&(typing||['stock','parts','hazard','fork','csa','admin'].indexOf(route)>=0||(same&&['home','notice','schedule','praise','library'].indexOf(route)>=0))){ markNav(); if(route==='admin'&&$('aTabs')){ document.querySelector('#main .page-h').innerHTML=admHead(); document.querySelector('[data-at=users]').textContent=admUsers(); } return; }   // 시트 주소와 대기 인원은 휴대폰에 두지 않아 새 자료가 온 뒤에 채움
  var y=window.scrollY; go(route,true); window.scrollTo(0,y);
}
function showApp(){ $('loginView').classList.add('hidden'); $('appView').classList.remove('hidden'); buildChrome(); }
/* 예전 서버 코드(권한 기능 전)와도 동작하도록 보정 */
function compat(r){
  var u=r.user||{};
  if(!u.perms){
    var adm=u.role==='admin', g=u.role==='guest';
    u.guest=g; u.role=adm?'관리자':g?'게스트':'직원';
    u.perms={home:true,notice:false,kpi:true,org:true,phone:!g,voice:!!r.posts,post:!g,writeNotice:false,answer:adm,users:false};
  }
  if(!('transfer' in u.perms)) u.perms.transfer=false;
  if(!('stock' in u.perms)) u.perms.stock=u.perms.stockAdmin=false;   // 서버 새 버전 배포 전에는 메뉴를 숨김
  if(!('hazard' in u.perms)) u.perms.hazard=false;
  if(!r.config.libCategories){ ['schedule','library','praise','writeSchedule','writeLibrary','writePraise','report'].forEach(function(k){u.perms[k]=false;});
  }
  if(r.teamSize==null) r.teamSize=(r.org||[]).length;
  (r.kpi||[]).forEach(function(k){ if(!k.detail) k.detail=[]; });
  return r;
}
function showLogin(msg){ $('appView').classList.add('hidden'); $('loginView').classList.remove('hidden'); $('err').textContent=msg||''; window.scrollTo(0,0); }
function logout(){ if(D&&(xcBusy()||csJ.concat(bgJ).some(function(j){ return j.mem; }))&&!confirm('아직 저장 중인 내용이 있습니다. 지금 로그아웃하면 저장되지 않습니다. 로그아웃하시겠습니까?')) return; if(xcBC) xcBC.postMessage('out'); csJ=[]; bgJ=[]; bgBad=[]; fk=null; fkDraft={}; csBad=[]; cs=null; csArea=null; clearShell(); parts=null; partBy={}; ptQ=''; ptF='all'; ptTh={}; ptFull={}; ptWait=[]; hz=null; hzOpen=null; hzDraft={}; hzT='H'; hzPhotoCache={}; document.body.classList.add('noprint-user'); xcOff(); clearInterval(xTimer); clearInterval(stkTimer); stk=null; stkPast=null; stkDraft=null; stkQ=''; stkTab='board'; stkF='todo'; xOpen=false; if($("xPanel")) $("xPanel").remove(); document.body.classList.remove("noscroll"); X=null; xSel=[]; xPick=[]; xMemo=''; xBlobs={}; call('logout',token).catch(function(){}); var st=store(), ss=sstore(); if(st) st.removeItem(TOKEN_KEY); if(ss) ss.removeItem(TOKEN_KEY); token=null; D=null; try{history.replaceState(null,'',location.pathname);}catch(e){} showLogin(); }

/* ---------- 메뉴 ---------- */
var ICON={
  turn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.5 3v5h-5"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  kpi:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  org:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 7v4M5 16v-3h14v3"/></svg>',
  fork:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16V9h5l3.5 5V16M5 9V4.5h5l2.5 8"/><circle cx="5.5" cy="17.5" r="2"/><circle cx="11.5" cy="17.5" r="2"/><path d="M16 4v15.5h5.5"/></svg>',
  voice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.2-4.4A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 14h4.5"/></svg>'};
ICON.notice='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
ICON.admin='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M17 11l1.5 1.5L22 9"/></svg>';
ICON.schedule='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
ICON.library='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h5l2 2h9v13a1 1 0 0 1-1 1H4z"/><path d="M8 13h8M8 16h5"/></svg>';
ICON.praise='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/></svg>';
ICON.user='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
ICON.out='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></svg>';
ICON.print='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 9V3h10v6M7 18H4v-8h16v8h-3"/><path d="M7 14h10v7H7z"/></svg>';
ICON.more='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
ICON.install='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';
ICON.transfer='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="14" rx="2.5"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2.5h5L16 6"/></svg>';
ICON.zoom='<svg class="zm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>';
ICON.sheet='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9h8M8 13h8M8 17h8M12 9v8"/></svg>';
ICON.parts='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M20 11V7.5L12 3 4 7.5v9l7 4M4 7.5l8 4.5 8-4.5M12 12v3"/><circle cx="16.5" cy="16.5" r="3"/><path d="M18.8 18.8L21 21"/></svg>';
ICON.stock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 10l1.3 1.3 2.2-2.4M14 10.5h2M8.5 15.5l1.3 1.3 2.2-2.4M14 16h2"/></svg>';
ICON.upload='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>';
ICON.hazard='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5L22 20.5H2z"/><path d="M12 10v5M12 17.2v.6" stroke-linecap="round"/></svg>';
ICON.lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
ICON.clip='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.4 3.4 0 0 1 4.8 4.8L9.5 17a1.7 1.7 0 0 1-2.4-2.4L14.5 7"/></svg>';
ICON.link='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17"/></svg>';
ICON.image='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 18l5.5-5 3.5 3 3-2.5 4 4"/></svg>';
ICON.doc='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/></svg>';
var CHEV_L='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 3L5 8l5 5"/></svg>', CHEV_R='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3l5 5-5 5"/></svg>', DOW=['일','월','화','수','목','금','토'];
var ALL_MENU=FIELD?[['home','홈','home'],['csa','CSA','hazard'],['stock','재고실사','stock'],['fork','지게차','hazard'],['hazard','현장 등록','hazard'],['parts','자재 찾기','parts'],['library','자료실','library']]
  :[['home','홈','home'],['notice','공지','notice'],['kpi','KPI','kpi'],['schedule','일정','schedule'],['praise','칭찬','praise'],['org','조직도','org'],['voice','개선 제안','voice'],['admin','관리','users']];
var MENU=[];
function sheetUrl(){ var u=isAdmin()&&D.sheetUrl||''; return /^https:\/\/docs\.google\.com\/spreadsheets\//.test(u)?u:''; }
function isAdmin(){ return !!(D&&D.user&&(D.user.role==='관리자'||D.user.role==='admin')); }
/* 출력(인쇄)·사진 전달은 관리자만 — 권한 탭 설정과 상관없이 */
var ADMIN_ONLY=['report','stockAdmin','transfer'];
function can(k){ if(ADMIN_ONLY.indexOf(k)>=0&&!isAdmin()) return false; return !!(D&&D.user&&D.user.perms&&D.user.perms[k]); }
function buildChrome(){
  var info=D.info, u=D.user;
  document.body.classList.toggle('noprint-user',!isAdmin());
  MENU=ALL_MENU.filter(function(m){return can(m[2]);});
  setCompany(info['회사명']); info['회사명']=CO;
  $('miniLogo').innerHTML='<img class="full" src="logo.svg" alt="'+esc(CO)+'"><img class="mk" src="mark.svg" alt=""><span class="tm">'+esc(info['팀명']||'')+'</span>';
  function badge(m){ return m[0]==='admin'&&D.pendingUsers?'<em class="nb">'+D.pendingUsers+'</em>':''; }
  $('topnav').innerHTML=MENU.map(function(m){return '<a href="#'+m[0]+'" data-r="'+m[0]+'">'+ICON[m[0]]+m[1]+badge(m)+'</a>';}).join('');
  var mx=FIELD?6:5, mainM=MENU.length>mx?MENU.slice(0,mx-1):MENU, moreM=MENU.length>mx?MENU.slice(mx-1):[];
  $('bottomnav').innerHTML=mainM.map(function(m){return '<a href="#'+m[0]+'" data-r="'+m[0]+'">'+ICON[m[0]]+m[1]+badge(m)+'</a>';}).join('')+
    (moreM.length?'<a href="#more" id="moreBtn" data-more="'+moreM.map(function(m){return m[0];}).join(',')+'">'+ICON.more+'더보기'+(moreM.some(function(m){return m[0]==='admin'&&D.pendingUsers;})?'<em class="nb">'+D.pendingUsers+'</em>':'')+'</a>':'');
  if($('moreBtn')) $('moreBtn').onclick=function(e){ e.preventDefault(); e.stopPropagation();
    var mdl=modal('<h2>메뉴</h2><div class="moregrid">'+moreM.map(function(m){return '<a href="#'+m[0]+'" data-mm="'+m[0]+'">'+ICON[m[0]]+'<span>'+m[1]+badge(m)+'</span></a>';}).join('')+'</div>');
    mdl.el.querySelectorAll('[data-mm]').forEach(function(a){ a.onclick=function(ev){ ev.preventDefault(); ev.stopPropagation(); mdl.close(); go(a.dataset.mm); }; }); };
  var who = u.guest ? '<div class="me"><i>손님</i><div><b>게스트</b><span>비회원</span></div></div><button id="loginLink">'+ICON.user+'<span>로그인</span></button>'
    : '<div class="me"><i>'+esc(String(u.name||'').slice(-2))+'</i><div><b>'+esc(u.name)+'님</b><span>'+esc(u.role)+'</span></div></div><button id="pwLink" title="내 정보" aria-label="내 정보">'+ICON.user+'<span>내 정보</span></button><button id="logoutLink">'+ICON.out+'<span>로그아웃</span></button>';
  $('who').innerHTML=(FIELD?'<button id="teamLink">'+ICON.home+'<span>퓨얼셀팀으로 이동</span></button>':'')+(!FIELD&&!u.guest?'<button id="fieldLink" title="직원용 앱" aria-label="직원용 앱">'+ICON.stock+'<span>직원용 앱</span></button>':'')+(can('transfer')?'<button id="xHead" title="대화·사진" aria-label="대화·사진">'+ICON.chat+'<span>대화·사진</span><em class="xbadge hidden" id="xBadge"></em></button>':'')+
    (sheetUrl()?'<button id="sheetLink" title="구글 시트" aria-label="구글 시트">'+ICON.sheet+'<span>구글 시트</span></button>':'')+(FIELD?'':'<button id="instHead" class="hidden">'+ICON.install+'<span>앱 설치</span></button>')+who;
  if($('instHead')) $('instHead').onclick=doInstall; refreshInstall();
  if($('xHead')) $('xHead').onclick=xcShow;
  if($('loginLink')) $('loginLink').onclick=logout;
  if($('sheetLink')) $('sheetLink').onclick=function(){ window.open(sheetUrl(),'_blank','noopener'); };
  if($('fieldLink')) $('fieldLink').onclick=function(){ if(window.matchMedia('(max-width:819px)').matches) openFieldApp(); else location.href='work.html'; };
  if($('teamLink')) $('teamLink').onclick=function(){ location.href='index.html'; };
  if($('logoutLink')) $('logoutLink').onclick=logout;
  if($('pwLink')) $('pwLink').onclick=openMyInfo;
  $('footer').innerHTML=esc(info['회사명']||'')+' '+esc(info['팀명']||'')+(info['근무지']?' · '+esc(info['근무지']):'')+(info['문의']?'<br>문의 '+esc(info['문의']):'');
  fkBadge();
}
/* 메뉴 이동: 구글 웹 앱 틀 안에서도 동작하도록 주소(#) 대신 직접 화면 전환 */
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]'); if(!a||!D||a.id==='moreBtn'||a.dataset.mm) return;
  e.preventDefault(); if(a.dataset.nid) noticeOpen=a.dataset.nid; go(a.getAttribute('href').slice(1));
});
function markNav(){
  var mr=route==='report'?'kpi':route;
  document.querySelectorAll('[data-r]').forEach(function(a){a.classList.toggle('on',a.dataset.r===mr);});
  if($('moreBtn')) $('moreBtn').classList.toggle('on',$('moreBtn').dataset.more.split(',').indexOf(mr)>=0);
}
function go(r,back){
  var ids=MENU.map(function(m){return m[0];});
  var sub=''; if(r&&r.indexOf('kpi/')===0){ sub=r.slice(4); r='kpi'; }
  if(!FIELD&&(r==='stock'||r==='parts'||r==='hazard'||r==='fork'||r==='csa'||r==='library')){ location.href='work.html#'+r; return; }
  if(r==='transfer'){ if(can('transfer')) setTimeout(function(){ if(!xc) xcWant=true; else if(!xc.open) xcOpen(); },0); r=(route&&route!=='transfer'&&route!=='none')?route:'home'; }
  if(r==='report'&&!can('report')) r='kpi';
  if(ids.indexOf(r)<0&&r!=='report') r=ids[0]||'none';
  if(r==='stock') stkPast=null;
  if(r==='hazard'){ hzOpen=hzRe; hzRe=null; }
  csFull=fullRe; fullRe=false; document.body.classList.remove('cs-full');
  if(xRe){ xRe=false; setTimeout(openXPanel,0); }
  if(r==='csa'&&!back){ csArea=csMv=csAsk=csUd=csPre=null; csTab='map'; csQ=csSt=csF=''; }
  if(!back) bkPush(r);
  kuBar();
  route=r; if(r==='kpi'&&sub) kpiCat=sub;
  bkUrl();
  markNav();
  document.body.classList.toggle('printmode',r==='report');
  if(D.cached&&r==='voice'){ $('main').innerHTML='<div class="card empty" style="margin-top:20px">'+(D.failed?'불러오지 못했습니다. 인터넷 연결을 확인한 뒤 화면을 다시 열어 주십시오.':'불러오는 중…')+'</div>'; return; }
  ({home:FIELD?renderFieldHome:renderHome,hazard:renderHazard,fork:renderFork,csa:renderCsa,parts:renderParts,notice:renderNotice,kpi:renderKpi,schedule:renderSchedule,library:renderLibrary,stock:renderStock,praise:renderPraise,report:renderReport,org:renderOrg,voice:renderVoice,admin:renderAdmin,
    none:function(){$('main').innerHTML='<div class="card empty" style="margin-top:20px">이용 가능한 메뉴가 없습니다. 관리자에게 문의해 주십시오.</div>';}})[r]();
  window.scrollTo(0,0);
}

/* =====================================================================
   뒤로가기: 열린 창 → 상세 화면 → 전에 보던 메뉴 → 홈 순서로 한 단계씩
   · 화면 단계만큼 브라우저 기록을 미리 쌓아 두고, 뒤로가기가 눌리면 한 단계만 되돌림
   · 기록은 사용자가 화면을 누를 때만 쌓음 (크롬은 누르지 않고 쌓은 기록을 건너뜀)
   · 앱에서는 홈에서 한 번 더 눌러야 종료됨
   ===================================================================== */
var bkNav=[], bkD=(history.state&&history.state.d)||0, bkSkip=false;
var bkApp=!!((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true||/^android-app:/.test(document.referrer)), bkSib=location.origin!=='null'&&document.referrer.indexOf(location.origin+'/')===0;   // 두 앱 사이를 오간 경우: 홈에서 뒤로 가면 전에 쓰던 앱으로
function bkUrl(){ try{ history.replaceState({d:bkD},'','#'+route); }catch(e){} }
function bkPush(r){
  if(!D||!route||route==='none') return;
  if(r===route) return;
  if(r==='home'){ bkNav=[]; return; }
  bkNav.push({r:route,c:kpiCat,y:window.scrollY}); if(bkNav.length>30) bkNav.shift();
}
function bkIn(){ return !!D&&!$('appView').classList.contains('hidden'); }
/* 지금 화면에서 뒤로 갈 단계 목록 (맨 위가 먼저) */
function bkSteps(){
  var L=[], ms=document.querySelectorAll('.modal');
  for(var i=ms.length-1;i>=0;i--) L.push({m:ms[i]});
  if($('lv')) L.push({f:function(){ $('lvX').click(); }});
  if(!bkIn()) return L;
  if($('xPanel')&&xOpen) L.push({f:closeXPanel}); if(xc&&xc.open&&!CHATW&&(xc.mob||!xcPC())){ if(xc.tray) L.push({f:function(){ xcTray(false); }}); if(xc.mob&&!xc.ls) L.push({f:xcList}); L.push({f:xcClose}); }
  if(route==='csa'&&csFull) L.push({f:function(){ csFull=false; csDraw(); }}); if(route==='csa'&&(csMv||csAsk||csPre)) L.push({f:function(){ csMv=null; csAsk=null; csPre=null; csDraw(); }}); if(route==='csa'&&csTab!=='map') L.push({f:function(){ csTab='map'; csDraw(); }}); if(route==='csa'&&csTab==='map'&&csArea) L.push({f:function(){ csArea=null; csSt=''; csDraw(); window.scrollTo(0,0); }});
  var b=route==='library'&&libOpen?$('lBack'):route==='hazard'&&hzOpen?$('hzBack'):route==='stock'&&stkPast?$('stkBack'):route==='stock'&&stkAdmin()&&stk&&stk.cur&&stkTab!=='board'?document.querySelector('[data-kt2=board]'):null;
  if(b) L.push({f:function(){ b.click(); }});
  bkNav.slice().reverse().forEach(function(){ L.push({f:bkPage}); });
  if(!bkNav.length&&route!=='home'&&MENU.some(function(m){ return m[0]==='home'; })) L.push({f:bkPage});
  return L;
}
function bkPage(){ var e=bkNav.pop()||{r:'home',c:kpiCat,y:0}; kpiCat=e.c; go(e.r,true); window.scrollTo(0,e.y); }
function bkModal(m){
  if(m.bkDirty&&!confirm('입력 중인 내용이 있습니다. 저장하지 않고 닫으시겠습니까?')) return;
  var c=m.querySelector('[data-close]')||[].slice.call(m.querySelectorAll('.acts button')).filter(function(b){ return /^(취소|닫기)$/.test(b.textContent.trim()); })[0];
  if(c) c.click(); else if(!m.querySelector('#cCancel')&&m.bkClose) m.bkClose();   // 최초 비밀번호 변경 창은 닫지 않음
}
/* 필요한 만큼 기록을 쌓음 */
function bkSync(){
  if(bkSkip||CHATW) return; var need=bkSteps().length+(bkApp&&!bkSib?1:0);
  try{ while(bkD<need){ bkD++; history.pushState({d:bkD},'',location.href); } }catch(e){}
}
document.addEventListener('click',function(){ setTimeout(bkSync,0); },true);
document.addEventListener('input',function(e){ var m=e.target.closest('.modal'); if(m&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName)&&!/search|checkbox|radio|file/.test(e.target.type)) m.bkDirty=true; });
window.addEventListener('popstate',function(e){
  var d=(e.state&&e.state.d)||0, back=d<bkD; bkD=d;
  if(bkSkip){ bkSkip=false; if(bkIn()) bkUrl(); return; }
  if(!back) return;
  var s=bkSteps()[0];
  if(s){ if(s.m) bkModal(s.m); else s.f(); if(bkIn()) bkUrl(); return; }
  if(bkApp&&!bkSib){ toast('한 번 더 누르면 앱이 종료됩니다.'); if(bkD>0){ bkSkip=true; history.go(-bkD); } }
  else history.go(-(bkD+1));   // 남은 기록을 건너뛰고 전에 보던 곳으로
});

/* =====================================================================
   KPI 평가 (ScoreCard 기준: 100% 이상 GREEN / 85~99% YELLOW / 84% 이하 RED)
   ===================================================================== */
function rate(k,v){
  if(v==null) return null;
  if(k.target==null) return null;
  if(k.dir==='↓'){ if(v<=k.target) return 1; return k.target>0 ? k.target/v : 0; }
  if(k.target===0) return 1;
  return v/k.target;
}
function grade(r){ if(r==null) return 'N'; if(r>=0.9999) return 'G'; if(r>=0.85) return 'Y'; return 'R'; }
var GRADE={G:['✓','달성'],Y:['△','개선 필요'],R:['✕','미달'],N:['–','미입력']};
function latestMonth(){ var m=-1; D.kpi.forEach(function(k){k.months.forEach(function(v,i){ if(v!=null&&i>m) m=i; });}); return Math.max(0,m); }
function monthSummary(m){
  var c={G:0,Y:0,R:0,N:0};
  D.kpi.forEach(function(k){ c[gradeOf(k,k.months[m])]++; });
  return c;
}

/* =====================================================================
   홈 (첫 화면: 공지·일정·KPI·팀 소개)
   ===================================================================== */
/* 무재해: 기준일이 1일째. 0 이하면 아직 시작 전 */
function safeDay(v){ var a=String(v||'').match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); if(!a) return null; var n=new Date(); return Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(+a[1],a[2]-1,+a[3]))/864e5)+1; }
function safeFrom(v){ var a=String(v).match(/^\d{4}\D+(\d{1,2})\D+(\d{1,2})/); return +a[1]+'/'+(+a[2]); }
function renderHome(){
  var i=D.info, m=D.kpi?latestMonth():0, s=D.kpi?monthSummary(m):{G:0,Y:0,R:0,N:0}, total=s.G+s.Y+s.R;
  var photo=i['대표사진URL'], safe=safeDay(i['무재해기준일']);
  var h='<section class="hero'+(photo?' photo':'')+'"'+(photo?' style="background-image:url(\''+esc(encodeURI(photo))+'\')"':'')+'>'+
    '<svg class="wv" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true"><use href="#waves"/></svg>'+
    '<div class="ht"><h1>'+esc(i['팀명']||'')+'</h1><p>'+esc(i['한줄소개']||'')+'</p></div>'+
    '<div class="hs">'+
      (safe!=null?'<div><span>무재해</span><b>'+(safe>0?safe.toLocaleString('ko-KR')+'<small>일</small>':safeFrom(i['무재해기준일'])+'<small>시작</small>')+'</b></div>':'')+
      (D.kpi?'<div><span>'+(m+1)+'월 KPI 달성</span><b>'+s.G+'<small>/ '+total+'</small></b></div>':'')+
      '<div><span>인원</span><b>'+D.teamSize+'<small>명</small></b></div></div></section>';
  if(D.fork&&can('users')&&D.fork.bad) h+='<a class="fk-bad'+(D.fork.wait?'':' run')+'" href="work.html#fork"><b>'+(D.fork.wait?'지게차 이상 확인 필요 '+D.fork.wait+'건':'지게차 수리 중 '+D.fork.bad+'건')+'</b><span>'+(D.fork.wait?'내용을 확인하고 수리 방법을 정해 주십시오.':'수리가 끝나면 완료로 등록해 주십시오.')+'</span></a>';
  h+='<div class="hgrid'+(D.notices&&D.events?'':' one')+'">';
  if(D.notices){
    var ns=sortedNotices();
    h+='<section class="card hc"><div class="hc-h"><b>공지사항</b><a href="#notice">더보기</a></div>';
    if(!ns.length) h+='<div class="empty">등록된 공지사항이 없습니다.</div>';
    else { var f=ns[0];
      h+='<a class="nfeat sm" href="#notice" data-nid="'+esc(f.id)+'"><div class="nf-top"><span class="nf-badge">'+(isNew(f)?'NEW':'최신')+'</span>'+(f.pin?'<span class="nf-pin">중요</span>':'')+'<span class="nf-date">'+esc(f.date)+'</span></div>'+
        '<div class="nf-title">'+esc(f.title)+'</div><div class="nf-body clamp">'+esc(f.body)+'</div></a>';
      ns.slice(1,4).forEach(function(n){ h+='<a class="nrow" href="#notice" data-nid="'+esc(n.id)+'">'+(n.pin?'<span class="chip pin">중요</span>':'')+'<b>'+esc(n.title)+'</b><span>'+esc(n.date)+'</span></a>'; });
    }
    h+='</section>';
  }
  if(D.events){
    var today=ymd(new Date()), up=D.events.filter(function(e){return e.end>=today;}).sort(function(a,b){return a.start<b.start?-1:1;}).slice(0,5);
    h+='<section class="card hc"><div class="hc-h"><b>주요 일정</b><a href="#schedule">더보기</a></div>';
    if(!up.length) h+='<div class="empty sm">등록된 일정이 없습니다.</div>';
    up.forEach(function(e){ var d=e.start.split('-'); h+='<a class="evmini'+(e.start<=today?' now':'')+'" href="#schedule"><span class="evd2"><b>'+(+d[1])+'/'+(+d[2])+'</b><small>'+DOW[new Date(+d[0],+d[1]-1,+d[2]).getDay()]+'</small></span><span class="evt"><b>'+esc(e.title)+'</b><small>'+esc(e.category)+(e.time?' · '+esc(e.time):'')+(e.place?' · '+esc(e.place):'')+'</small></span></a>'; });
    h+='</section>';
  }
  h+='</div>';
  if(D.month&&can('hazard')) h+='<section class="card hc mc"><div class="hc-h"><b>'+(+D.month.ym.slice(5))+'월 진행 상황</b><span class="mp-l">'+monLeft(D.month.ym)+'</span></div><div class="mps">'+monHtml(D.month)+'</div></section>';
  if(D.kpi) h+='<section class="card hc hk"><div class="hc-h"><b>'+(m+1)+'월 KPI 현황</b>'+(can('kpi')?'<a href="#kpi">더보기</a>':'')+'</div>'+kpiMiniHtml(m)+'</section>';
  h+='<section class="card hc about"><div class="hc-h"><b>담당 업무</b></div>'+(i['팀소개']?'<p class="esc-nl">'+esc(i['팀소개'])+'</p>':'')+'<div class="svcs">'+
    D.services.map(function(sv){ return '<div class="sv"><small>'+esc(sv.group||'')+'</small><b>'+esc(sv.title)+'</b><span>'+esc(sv.desc)+'</span></div>'; }).join('')+'</div></section>';
  $('main').innerHTML=h;
  bindKpiNav();
}
/* ---------- 현장 앱 홈: 큰 버튼 ---------- */
function renderFieldHome(){
  var b=function(on,r,ic,t,sub,cls,id){ return on?'<a class="wb'+(cls||'')+'" href="#'+r+'">'+ICON[ic]+'<b>'+t+'</b><span'+(id?' id="'+id+'"':'')+'>'+sub+'</span></a>':''; }, z=D.hazard?D.hazard.open:null;
  var K=D.fork&&D.fork.day===ymd(new Date())?D.fork:null;
  var tiles=b(can('hazard')&&(D.csa||can('users')),'csa','csa','CSA 현황',D.csaReq?'<i class="new">작업 요청 '+D.csaReq+'건</i>':D.csa?'창고별 배치 · 이동 · 상태':'배치도 준비 필요')+b(can('hazard'),'fork','fork','지게차 점검',!K||!K.n?'작업 전 점검':K.bad?'<i class="new">'+(K.wait?(can('users')?'이상 확인 필요 ':'이상 ')+K.wait+'건':'수리 중 '+K.bad+'건')+'</i> · 오늘 '+K.done+' / '+K.n+'대':K.done<K.n?'오늘 '+K.done+' / '+K.n+'대 점검':'오늘 점검 완료')+
    b(can('stock'),'stock','stock','재고실사',D.stock?'진행 중 · '+esc(D.stock.title):'진행 중인 실사 확인',D.stock?' on':'')+
    b(can('parts'),'parts','parts','자재 찾기','품번 · 사진 · 위치')+
    b(can('hazard'),'hazard','hazard','현장 등록',D.month?hzTs(D.month).map(function(t){ var x=D.month[t]; return t==='M'?'오불출 '+(x.done+x.open)+'건':HZN[t]+' '+x.done+(x.target==null?'건':'/'+x.target); }).join(' · '):z?'조치 필요 '+z+'건':'잠재위험 · 3정5S · 오불출')+
    b(can('library'),'library','library','자료실','표준작업서 · 교육자료');
  $('main').innerHTML='<div class="wh"><div><h1>'+esc(D.user.name)+'님</h1><p>'+new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'})+'</p></div><a class="btn ghost wt" href="index.html">'+ICON.home+'퓨얼셀팀</a></div>'+
    (D.failed?'<div class="card empty" style="margin-bottom:12px">인터넷 연결을 확인하고 앱을 다시 열어 주십시오.</div>':'')+
    (tiles?'<div class="wt2">'+tiles+'</div>'+(window.SAMPLE?'':'<a class="wl" href="sample.html?learn=1"><b>사용법 연습</b><span>반짝이는 곳을 따라 눌러 보며 배웁니다</span><i>›</i></a>'):'<div class="card empty">이용 가능한 메뉴가 없습니다. 관리자에게 문의해 주십시오.</div>');
  xUpdateBadge(); fkBadge();
}
/* 달성/개선 필요/미달 비율 막대 + 개수 */
function bar3Html(s){
  var ev=s.G+s.Y+s.R;
  return '<div class="bar3">'+(ev?gList().map(function(g){ return s[g]?'<i class="d-'+g+'" style="flex:'+s[g]+'"></i>':''; }).join(''):'<i style="flex:1;background:#E3E5EA"></i>')+'</div>'+
    '<div class="lg3">'+gList().map(function(g){ return '<span><i class="d-'+g+'"></i>'+GRADE[g][1]+'<b>'+s[g]+'</b></span>'; }).join('')+'</div>';
}
function kpiMiniHtml(m){
  var s=monthSummary(m), ev=s.G+s.Y+s.R;
  return '<div class="km"><div class="km-l"><div class="km-v"><b>'+s.G+'</b><span>/ '+ev+' 항목 달성</span></div>'+bar3Html(s)+'</div>'+
    '<div class="kmr-list">'+kpiCats().map(function(c){ var lab=CAT[c]||[c.charAt(0),c], cs=catStat(c,m);
      return '<button class="kmr" data-cat="'+esc(c)+'"><b>'+esc(lab[1])+'</b><span class="pil-d">'+cs.ks.map(function(k){ var v=k.months[m]; return '<i class="d-'+(v==null?'N':k.target==null?'T':gradeOf(k,v))+'"></i>'; }).join('')+'</span><em>'+(cs.t?cs.g+' / '+cs.t:catNo(cs).replace(' 관리',''))+'</em></button>'; }).join('')+'</div></div>';
}
/* =====================================================================
   KPI ScoreCard
   - 전체: 분야별 요약 / 분야 탭(안전·사람·품질·납기·비용): 지표별 그래프 + 엑셀과 같은 상세표
   ===================================================================== */
var CAT={Safety:['S','안전'],People:['P','사람'],Quality:['Q','품질'],Delivery:['D','납기'],Cost:['C','비용'],
  '안전(S)':['S','안전(S)','Safety'],'정확(Q)':['Q','정확(Q)','Quality'],'공급(D)':['D','공급(D)','Delivery'],'사람(P)':['P','사람(P)','People'],'효율(C)':['C','효율(C)','Cost']};
function catNo(cs){ return cs.ks.some(function(k){ return k.target!=null; })?'미입력':'추이 관리'; }
function catEn(c){ return CAT[c]&&CAT[c][2]||c; }
function kpiCats(){ var c=[]; D.kpi.forEach(function(k){ if(c.indexOf(k.cat)<0) c.push(k.cat); }); return c; }
/* 2027년 새 틀(분야가 '안전(S)' 모양)은 엑셀 [현황]처럼 달성/미달 두 단계로 판정 */
function kNew(k){ return /\([SPQDC]\)$/.test(k.cat); }
function kTwo(){ return !!(D.kpi&&D.kpi.length&&D.kpi.every(kNew)); }
function gList(){ return kTwo()?['G','R']:['G','Y','R']; }
function gradeOf(k,v){ if(k.target==null||v==null) return 'N'; if(kNew(k)) return (k.dir==='↓'?v<=k.target+5e-5:v>=k.target-5e-5)?'G':'R'; return grade(rate(k,v)); }
function kStat(k,v){ return k.target==null?'N':gradeOf(k,v); }
function pillHtml(k,v){ if(v==null) return '<span class="pill st-N">미입력</span>'; if(k.target==null) return '<span class="pill st-T">추이 관리</span>'; var g=gradeOf(k,v); return '<span class="pill st-'+g+'">'+GRADE[g][0]+' '+GRADE[g][1]+'</span>'; }
function tgtTxt(k){ return k.target==null?'목표 없음 · 추이 관리':'목표 '+fmtNum(k.target,k.unit)+k.unit+(k.target===0&&k.dir==='↓'?'':' '+(k.dir==='↓'?'이하':'이상')); }
/* 카드 안 작은 추이 그래프 (12개월) */
function sparkSvg(k,m){
  var W=240,H=56,pt=6,pb=4,bw=W/12,ih=H-pt-pb;
  var vals=k.months.filter(function(x){return x!=null;}), top=Math.max.apply(null,vals.concat([k.target||0,0]))*1.15||1;
  var y=function(v){return pt+ih-(Math.max(v,0)/top)*ih;};
  var g='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">';
  k.months.forEach(function(v,i){ var x=bw*i+bw*0.2, w=bw*0.6;
    if(v==null){ g+='<rect x="'+x+'" y="'+(pt+ih-2)+'" width="'+w+'" height="2" rx="1" fill="#E7E8EC"/>'; return; }
    var yy=y(v), hh=Math.max(pt+ih-yy,3);
    g+='<rect x="'+x+'" y="'+(pt+ih-hh)+'" width="'+w+'" height="'+hh+'" rx="2" fill="'+GCOL[kStat(k,v)]+'"'+(i===m?'':' fill-opacity=".45"')+'/>'; });
  if(k.target!=null){ var ty=y(k.target); g+='<line x1="0" x2="'+W+'" y1="'+ty+'" y2="'+ty+'" stroke="#2A2F3A" stroke-width="1.2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>'; }
  return g+'</svg>';
}
function catStat(c,m){ var ks=D.kpi.filter(function(k){return k.cat===c;}), g=0,t=0,r=0,y=0;
  ks.forEach(function(k){ var v=k.months[m]; if(k.target==null||v==null) return; t++; var x=gradeOf(k,v); if(x==='G')g++; if(x==='R')r++; if(x==='Y')y++; });
  return {ks:ks,g:g,t:t,st:t?(r?'R':y?'Y':'G'):'N'}; }
/* 맨 위: 이번 달 괜찮은가? */
/* 월간 의견·미달 대책 (엑셀에서 올린 내용. 게스트에게는 보내지 않음) */
function notesOf(m,name){ return (D.notes||[]).filter(function(n){ return n.month===m+1&&n.name===name; }); }
function planLate(n){ return n.due&&n.status!=='완료'&&n.due<ymd(new Date()); }
function planHtml(n){
  var f=[]; if(n.owner) f.push('담당 '+esc(n.owner)); if(n.due) f.push((n.status==='완료'?'예정일 ':'완료 예정 ')+esc(n.due.replace(/-/g,'.')));
  var st=planLate(n)?'<i class="ps late">예정일 지남</i>':n.status?'<i class="ps'+(n.status==='완료'?' done':'')+'">'+esc(n.status)+'</i>':'';
  return '<div class="plan"><dl>'+(n.why?'<dt>사유</dt><dd class="esc-nl">'+esc(n.why)+'</dd>':'')+(n.plan?'<dt>대책</dt><dd class="esc-nl">'+esc(n.plan)+'</dd>':'')+'</dl>'+(f.length||st?'<p>'+st+(f.length?'<span>'+f.join(' · ')+'</span>':'')+'</p>':'')+'</div>'; }
function missOf(m){ return D.kpi.filter(function(k){ var v=k.months[m]; return k.target!=null&&v!=null&&gradeOf(k,v)!=='G'; }).sort(function(a,b){ return rate(a,a.months[m])-rate(b,b.months[m]); }); }
var ndOpen=null;
function kpiOverviewHtml(m){
  var s=monthSummary(m), ev=s.G+s.Y+s.R;
  var miss=missOf(m);
  var maxN=1, ms=[]; for(var i=0;i<12;i++){ var x=monthSummary(i); x.t=x.G+x.Y+x.R; ms.push(x); maxN=Math.max(maxN,x.t); }
  var h='<section class="ksum"><div><h2>'+(m+1)+'월 목표 달성</h2><div class="ks-v"><b>'+s.G+'<small>/ '+ev+'</small></b><span>'+(ev?Math.round(s.G/ev*100)+'%':'미입력')+'</span></div>'+bar3Html(s)+'</div>'+
    '<div><h2>월별 달성 현황</h2><div class="trend">'+ms.map(function(x,i){
      return '<button class="tm-b'+(i===m?' on':'')+'" data-mo="'+i+'" aria-label="'+(i+1)+'월, '+(x.t?x.t+'개 중 '+x.G+'개 달성':'미입력')+'"><span class="n">'+(x.t?x.G:'')+'</span><span class="c">'+
        (x.t?['R','Y','G'].map(function(g){ return x[g]?'<i class="d-'+g+'" style="height:'+(x[g]/maxN*100)+'%"></i>':''; }).join(''):'<i class="d-N"></i>')+'</span><span class="l">'+(i+1)+'<u style="text-decoration:none">월</u></span></button>'; }).join('')+'</div></div></section>';
  /* 미달 지표: 평소에는 한 줄, 누르면 사유와 대책을 펼침 (한 번에 하나) */
  if(miss.length){ var all=notesOf(m,'(원인과 대책)'), lack=0;
    h+='<section class="need"><h2>목표 미달 지표 <small>'+miss.length+'건</small></h2>'+miss.map(function(k){ var v=k.months[m], ps=notesOf(m,k.name), i=D.kpi.indexOf(k), on=ps.length&&ndOpen===m+'|'+k.name, st='';
      if(ps.length) st=ps.some(planLate)?'<i class="ps late">예정일 지남</i>':ps.every(function(n){ return n.status==='완료'; })?'<i class="ps done">대책 완료</i>':'<i class="ps">대책 진행 중</i>';
      else if(D.notes&&can('report')&&!all.length){ lack++; st='<i class="ps none">대책 미작성</i>'; }
      return '<div class="nw'+(on?' on':'')+'"><button class="nd" '+(ps.length?'data-nd="'+esc(m+'|'+k.name)+'" aria-expanded="'+!!on+'"':'data-kgo="'+i+'"')+'><b>'+esc(k.name)+'</b><span class="g"><strong>'+fmtNum(v,k.unit)+esc(k.unit)+'</strong> / '+esc(tgtTxt(k))+'</span><span class="s">'+st+'</span><em aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="'+(ps.length?'M3 6l5 5 5-5':'M6 3l5 5-5 5')+'"/></svg></em></button>'+
        (on?ps.map(planHtml).join('')+'<button class="nd-g" data-kgo="'+i+'">그래프 보기</button>':'')+'</div>'; }).join('')+all.map(planHtml).join('')+
      (lack?'<p class="nd-t">대책은 엑셀 [미달 대책] 시트에 적은 뒤 다시 올리면 표시됩니다.</p>':'')+'</section>'; }
  else if(ev) h+='<section class="need ok">'+(m+1)+'월 전 지표 목표 달성</section>';
  notesOf(m,'(주요 사항)').forEach(function(n){ h+='<section class="need mn"><h2>'+(m+1)+'월 주요 사항</h2><p class="esc-nl">'+esc(n.why)+'</p></section>'; });
  return h;
}
/* 전체 탭: 분야별 한눈에 보기 */
function bindKpiNav(){
  document.querySelectorAll('[data-cat]').forEach(function(b){ b.onclick=function(){ kpiCat=b.dataset.cat; kxOpen=null; if(route!=='kpi'){ go('kpi/'+kpiCat); return; } var y=window.scrollY; renderKpi(); window.scrollTo(0,y); }; });
  document.querySelectorAll('[data-mo]').forEach(function(b){ b.onclick=function(){ kpiMonth=+b.dataset.mo; renderKpi(); }; });
  document.querySelectorAll('[data-nd]').forEach(function(b){ b.onclick=function(){ var n=b.dataset.nd, y=window.scrollY; ndOpen=ndOpen===n?null:n; renderKpi(); window.scrollTo(0,y); [].some.call(document.querySelectorAll('[data-nd]'),function(e){ if(e.dataset.nd===n){ e.focus({preventScroll:true}); return true; } }); }; });
  document.querySelectorAll('[data-kgo]').forEach(function(b){ b.onclick=function(){ var k=D.kpi[+b.dataset.kgo]; if(kpiCat!=='all') kpiCat=k.cat; kxOpen=k.name; kxTab='chart';
    if(route!=='kpi') go('kpi/'+k.cat); else renderKpi();
    var el=$('kx'+D.kpi.indexOf(k)); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); }; });
  document.querySelectorAll('[data-kx]').forEach(function(b){ b.onclick=function(){ var n=b.dataset.kx, id=b.closest('.kx').id, y=window.scrollY; kxOpen=(kxOpen===n?null:n); kxTab='chart'; renderKpi(); window.scrollTo(0,y);
    if(kxOpen){ var el=$(id); if(el) el.scrollIntoView({behavior:'smooth',block:'nearest'}); } }; });
  document.querySelectorAll('[data-kt]').forEach(function(b){ b.onclick=function(){ kxTab=b.dataset.kt; var y=window.scrollY; renderKpi(); window.scrollTo(0,y); }; });
}
function renderKpi(){
  if(kpiMonth==null) kpiMonth=latestMonth();
  var m=kpiMonth, yr=D.info['KPI연도']||'', cats=kpiCats();
  if(kpiCat!=='all'&&cats.indexOf(kpiCat)<0) kpiCat='all';
  var h='<div class="kpi-head"><h1>'+esc(yr)+'년 KPI</h1>'+
    '<div class="kpi-ctl"><div class="mstep"><button id="mPrev" aria-label="이전 달"'+(m?'':' disabled')+'>‹</button><select id="monthSel" aria-label="기준 월">'+[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){return '<option value="'+i+'"'+(i===m?' selected':'')+'>'+(i+1)+'월</option>';}).join('')+'</select><button id="mNext" aria-label="다음 달"'+(m<11?'':' disabled')+'>›</button></div>'+
    (can('report')&&can('hazard')&&D.kpiUpload?'<button class="btn ghost rbtn" id="kfBtn" aria-label="KPI 엑셀 채우기">'+ICON.sheet+'KPI 엑셀 채우기</button>':'')+
    (can('report')&&D.kpiUpload?'<button class="btn ghost rbtn" id="kuBtn" aria-label="KPI 엑셀 올리기">'+ICON.upload+'KPI 엑셀 올리기</button>':'')+
    (can('report')?'<a class="btn ghost rbtn" href="#report" aria-label="보고서 출력">'+ICON.print+'보고서 출력</a>':'')+'</div></div>';
  h+=kpiOverviewHtml(m);
  h+='<div class="seg kseg"><button data-cat="all" class="'+(kpiCat==='all'?'on':'')+'">전체</button>'+cats.map(function(c){ var lab=CAT[c]||[c,c]; return '<button data-cat="'+esc(c)+'" class="'+(kpiCat===c?'on':'')+'">'+esc(lab[1])+'</button>'; }).join('')+'</div>';
  h+=kxListHtml(kpiCat==='all'?cats:[kpiCat],m);
  h+=kTwo()?'<div class="kfoot"><b class="t-G">달성</b> 목표 충족 · <b class="t-R">미달</b> 목표 미충족</div>':'<div class="kfoot"><b class="t-G">달성</b> 100% 이상 · <b class="t-Y">개선 필요</b> 85~99% · <b class="t-R">미달</b> 84% 이하 (목표 대비)</div>';
  $('main').innerHTML=h;
  if($('kfBtn')) $('kfBtn').onclick=kfForm;
  if($('kuBtn')) $('kuBtn').onclick=kuOpen;
  $('monthSel').onchange=function(){kpiMonth=+this.value;renderKpi();};
  $('mPrev').onclick=function(){ kpiMonth=Math.max(0,m-1); renderKpi(); }; $('mNext').onclick=function(){ kpiMonth=Math.min(11,m+1); renderKpi(); };
  bindKpiNav(); drawCharts(); bindStrips();
}
/* 분야 탭: 지표 목록(한 줄 요약) → 누르면 펼쳐서 그래프 / 상세표 / 활동 내역 */
var ACT_MAP=[['안전사고',/^사고 ?발생/],['잠재위험',/잠재위험/],['3정5S',/3정5S/],['납입이상',/납입이상/],['결품',/결품|생산 중단/],['개선사례',/비용 ?절감/]];
function actsFor(k){
  if(!D.activity) return null;
  var yr=String(D.info['KPI연도']||''), types=ACT_MAP.filter(function(a){return a[1].test(k.name);}).map(function(a){return a[0];});
  if(!types.length) return null;
  return D.activity.filter(function(a){ if(types.indexOf(a.type)<0) return false; if(yr&&a.date.slice(0,4)!==yr) return false;
    if(a.type==='결품'&&kNew(k)) return !/생산 중단/.test(k.name)||/생산 중단/.test(a.sub); if(a.type==='결품') return /누락/.test(a.sub)===/누락/.test(k.name); return true; })
    .sort(function(a,b){return a.date<b.date?1:-1;});
}
function ytdOf(k){ var done=k.months.filter(function(x){return x!=null;}); if(!done.length) return null;
  var avg=k.unit==='%'||/율|[습숙][숙련]/.test(k.name); if(k.unit==='명') return done[done.length-1];
  var sum=done.reduce(function(a,b){return a+b;},0); return avg?sum/done.length:sum; }
function kxListHtml(cats,m){
  var h='<div class="kx-list"><div class="kx-cols"><span>지표</span><span>'+(m+1)+'월 실적</span><span class="c-d">전월 대비</span><span>올해</span><span class="c-a">달성 월</span><span class="ms">'+[1,2,3,4,5,6,7,8,9,10,11,12].map(function(i){ return '<i'+(i-1===m?' class="on"':'')+'>'+i+'월</i>'; }).join('')+'</span><span></span></div>';
  cats.forEach(function(c){ var lab=CAT[c]||[c,c], cs=catStat(c,m);
    h+='<div class="kx-g"><b>'+esc(lab[1])+'</b><span>'+esc(catEn(c))+'</span><em>'+(cs.t?cs.t+'개 지표 중 '+cs.g+'개 달성':catNo(cs))+'</em></div>';
    cs.ks.forEach(function(k){ h+=kxHtml(k,m,D.kpi.indexOf(k)); }); });
  return h+'</div>';
}
/* 월 칸에 들어가는 짧은 숫자 (큰 금액은 만·억) */
function shortNum(v,u){ var a=Math.abs(v), f=function(x){ return x.toLocaleString('ko-KR',{maximumFractionDigits:x<10?1:0}); };
  var t=a>=1e8?f(v/1e8)+'억':a>=1e4?f(v/1e4)+'만':a>=100?f(Math.round(v)):v.toLocaleString('ko-KR',{maximumFractionDigits:1}); return t.length>6?'':t; }
function kxHtml(k,m,i){
  var v=k.months[m], st=v==null?'N':(k.target==null?'T':gradeOf(k,v)), pv=m>0?k.months[m-1]:null, open=kxOpen===k.name;
  var dTxt='<span class="kx-dd">–</span>';
  if(v!=null&&pv!=null){ var d=Math.round((v-pv)*100)/100;
    if(d===0) dTxt='<span class="kx-dd">변동 없음</span>';
    else { var good=k.target==null?null:(k.dir==='↓'?d<0:d>0);
      dTxt='<span class="kx-dd '+(good==null?'':good?'up':'dn')+'">'+(d>0?'▲ ':'▼ ')+fmtNum(Math.abs(d),k.unit)+'</span>'; } }
  var y=ytdOf(k), yl=k.unit==='명'?'현재':(k.unit==='%'||/율|[습숙][숙련]/.test(k.name)?'평균':'누계');
  var gs=k.months.map(function(x){return x==null?'N':gradeOf(k,x);}), nG=gs.filter(function(x){return x==='G';}).length, nT=k.target==null?0:k.months.filter(function(x){return x!=null;}).length;
  var acts=actsFor(k);
  var strip='<span class="kx-s">'+k.months.map(function(x,j){ var g=x==null?'N':(k.target==null?'T':gradeOf(k,x));
return '<i class="c-'+g+(j===m?' cur':'')+(x!=null&&shortNum(x,k.unit).length>3?' sm':'')+'" data-tip="'+(j+1)+'월 '+(x==null?'미입력':fmtNum(x,k.unit)+k.unit+(k.target==null?'':' · '+GRADE[g][1]))+'">'+'<u>'+(j+1)+'월</u>'+(x==null?'':'<b>'+shortNum(x,k.unit)+'</b>')+(g==='R'?'<s>✕</s>':'')+'</i>'; }).join('')+'</span>';
  var h='<section class="kx kx-'+st+(open?' open':'')+'" id="kx'+i+'"><button class="kx-h" data-kx="'+esc(k.name)+'">'+
    '<span class="kx-n"><b>'+esc(k.name)+'</b><small>'+esc(tgtTxt(k))+'</small></span>'+
    '<span class="kx-v">'+(v==null?'':'<span><b>'+fmtNum(v,k.unit)+'</b><small>'+esc(k.unit)+'</small></span>')+pillHtml(k,v)+'</span>'+
    '<span class="kx-d">'+dTxt+'</span>'+
    '<span class="kx-y">'+(y==null?'–':fmtNum(y,k.unit)+esc(k.unit))+'<small>'+yl+'</small></span>'+
    '<span class="kx-a">'+(nT?nG+' / '+nT:'–')+'</span>'+
    strip+'<span class="kx-m">전월 대비 '+dTxt+' · '+yl+' '+(y==null?'–':fmtNum(y,k.unit)+k.unit)+(nT?' · 달성 '+nG+'/'+nT+'개월':'')+'</span>'+
    '<span class="kx-c">'+'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6l5 5 5-5"/></svg></span></button>';
  if(open){
    h+='<div class="kx-b">';
    if(k.desc) h+='<div class="kd-desc esc-nl">'+esc(k.desc)+'</div>';
    var ps=notesOf(m,k.name); if(ps.length) h+='<div class="kx-pl"><b>'+(m+1)+'월 사유와 대책</b>'+ps.map(planHtml).join('')+'</div>';
    var tabs=[['chart','그래프'],['table','상세표']]; if(acts) tabs.push(['act','활동 내역 '+acts.length]);
    if(!tabs.some(function(t){return t[0]===kxTab;})) kxTab='chart';
    h+='<div class="kx-tabs">'+tabs.map(function(t){ return '<button data-kt="'+t[0]+'" class="'+(kxTab===t[0]?'on':'')+'">'+t[1]+'</button>'; }).join('')+'</div>';
    if(kxTab==='chart') h+='<div class="chart" data-k="'+esc(k.name)+'" role="img" aria-label="'+esc(k.name)+' 월별 실적 그래프"></div><div class="chart-key">'+(k.target==null?'<span><i class="kb d-T"></i>월 실적</span>':gList().map(function(g){ return '<span><i class="kb d-'+g+'"></i>'+GRADE[g][1]+'</span>'; }).join(''))+(k.target!=null?'<span><i class="kt"></i>월 목표</span>':'')+'</div>';
    else if(kxTab==='table') h+=kpiTableHtml(k,m);
    else h+=actListHtml(acts);
    h+='</div>';
  }
  return h+'</section>';
}
function actListHtml(acts){
  if(!acts.length) return '<div class="ac-empty">등록된 활동 내역이 없습니다.</div>';
  var n=0, done=0; acts.forEach(function(a){ var c=a.count==null?1:a.count; n+=c; if(/완료/.test(a.status)) done+=c; });
  var open=acts.filter(function(a){return a.status&&!/완료/.test(a.status);}).length;
  var h='<div class="ac-sum">올해 <b>'+n+'건</b>'+(done?' · 완료 <b>'+done+'</b>':'')+(open?' · 진행 중 <b class="t-R">'+open+'</b>':'')+'</div><div class="ac-list">';
  acts.slice(0,60).forEach(function(a){
    var c=a.count==null||a.count===1||a.count===0?'':' · '+a.count+'건';
    h+='<div class="ac"><div class="ac-h"><b>'+esc(a.date.slice(5).replace('-','/'))+'</b>'+(a.sub?'<span class="chip">'+esc(a.sub)+'</span>':'')+(a.place?'<span class="ac-pl">'+esc(a.place)+'</span>':'')+
      '<span class="ac-c">'+esc(c.replace(' · ',''))+'</span>'+(a.status?'<em class="ac-st '+(/완료/.test(a.status)?'ok':'ing')+'">'+esc(a.status)+'</em>':'')+'</div>';
    if(a.problem) h+='<div class="ac-r"><span>문제</span><p class="esc-nl">'+esc(a.problem)+'</p></div>';
    if(a.action) h+='<div class="ac-r"><span>대책</span><p class="esc-nl">'+esc(a.action)+'</p></div>';
    var meta=[]; if(a.owner) meta.push('담당 '+esc(a.owner)); if(a.done) meta.push('완료 '+esc(a.done.slice(5).replace('-','/'))); if(a.saving!=null) meta.push('절감 '+fmtNum(a.saving,'')+'');
    if(a.photo) meta.push('<a href="'+esc(a.photo)+'" target="_blank" rel="noopener">사진 보기</a>');
    if(meta.length) h+='<div class="ac-m">'+meta.join(' · ')+'</div>';
    h+='</div>'; });
  if(acts.length>60) h+='<div class="ac-empty">최근 60건까지 표시됩니다.</div>';
  return h+'</div>';
}
/* 지표 1개: 제목 + 기준 + 그래프 + 상세표 */
function cellFmt(v,item,unit){
  if(v==null) return '';
  if(/달성/.test(item)) return Math.round(v*1000)/10+'%';
  return fmtNum(v,unit==='%'?'':unit);
}
function kpiTableHtml(k,m){
  var rows=[], hasPrev=false;
  if(k.detail&&k.detail.length){
    k.detail.forEach(function(d){ if(d.prev!=null) hasPrev=true; rows.push({group:d.group,item:d.item,prev:d.prev,months:d.months}); });
  } else {
    rows.push({group:'',item:'목표',months:k.months.map(function(){return k.target;})});
    rows.push({group:'',item:'실적',months:k.months});
  }
  var h='<div class="tscroll"><table class="kt"><thead><tr><th class="c1" colspan="2">구분</th>'+(hasPrev?'<th>'+(D.info['KPI연도']?+D.info['KPI연도']-1:2025)+'년<br><small>실적</small></th>':'')+
    [1,2,3,4,5,6,7,8,9,10,11,12].map(function(i){return '<th'+(i-1===m?' class="sel"':'')+'>'+i+'월</th>';}).join('')+'</tr></thead><tbody>';
  var spans={}; rows.forEach(function(r){ spans[r.group]=(spans[r.group]||0)+1; });
  var seen={};
  rows.forEach(function(r){
    var strong=/실적|누락|취득/.test(r.item), pct=/달성/.test(r.item);
    h+='<tr class="'+(strong?'strong':'')+(pct?' pct':'')+'">';
    /* 구분 칸은 한 칸(옆으로 밀어도 왼쪽에 고정)에 '그룹명 + 항목'을 함께 표시 */
    var first=r.group&&!seen[r.group]; if(first) seen[r.group]=1;
    h+='<th class="c1 lab'+(r.group?(first?' gfirst':' gcont'):'')+'" colspan="2">'+(r.group?'<span class="gn">'+(first?esc(r.group):'')+'</span>':'')+'<span class="in">'+esc(r.item)+'</span></th>';
    if(hasPrev) h+='<td class="prev">'+cellFmt(r.prev,r.item,k.unit)+'</td>';
    r.months.forEach(function(x,i){ h+='<td'+(i===m?' class="sel"':'')+'>'+cellFmt(x,r.item,k.unit)+'</td>'; });
    h+='</tr>';
  });
  if(k.target!=null){
    h+='<tr class="judge"><th class="c1 lab" colspan="2"><span class="in">월 판정</span></th>'+(hasPrev?'<td></td>':'')+k.months.map(function(x,i){ var g=gradeOf(k,x);
      return '<td'+(i===m?' class="sel"':'')+'>'+(x==null?'':'<span class="chip st-'+g+'" title="'+GRADE[g][1]+'">'+GRADE[g][0]+'</span>')+'</td>'; }).join('')+'</tr>';
  }
  return h+'</tbody></table></div><div class="muted tnote">단위 '+esc(k.unit||'-')+'</div>';
}
/* 그래프: 월별 막대(판정 색) + 목표 점선. 화면 폭에 맞춰 그리고, 막대에 손가락/마우스를 대면 값이 보입니다 */
var GCOL={G:'#1A9C68',Y:'#E8A317',R:'#D3264A',N:'#5B6472',T:'#5B6472'};
function niceMax(v){ if(v<=0) return 1; var e=Math.pow(10,Math.floor(Math.log10(v))), f=v/e; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; }
function drawCharts(){
  document.querySelectorAll('.chart[data-k]').forEach(function(el){
    var k=D.kpi.filter(function(x){return x.name===el.dataset.k;})[0]; if(!k) return;
    var W=Math.max(280,el.clientWidth), H=el.dataset.w?180:(W<500?180:210), pl=40, pr=10, pt=18, pb=26;
    var vals=k.months.filter(function(x){return x!=null;});
    var step=niceMax(Math.max.apply(null,vals.concat([k.target||0,0]))*1.12/4);
    var ints=vals.concat(k.target!=null?[k.target]:[]).every(function(x){return Math.round(x)===x;});
    if(k.unit==='%'&&Math.max.apply(null,vals.concat([k.target||0,0]))<=100) step=25;   // 100%까지인 지표는 0~100
    if(ints&&step<1) step=1;   // 건·명처럼 정수인 지표는 0.5 같은 눈금을 쓰지 않음
    var top=step*4;
    var iw=W-pl-pr, ih=H-pt-pb, bw=iw/12, y=function(v){return pt+ih-(v/top)*ih;};
    var svg='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">';
    for(var t=0;t<=4;t++){ var tv=top*t/4, ty=y(tv);
      svg+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+ty+'" y2="'+ty+'" stroke="'+(t?'#EEEFF2':'#CED0D6')+'"/>'+
        '<text x="'+(pl-6)+'" y="'+(ty+4)+'" text-anchor="end" class="ax">'+(Math.round(tv*100)/100).toLocaleString('ko-KR')+'</text>'; }
    k.months.forEach(function(v,i){
      var cx=pl+bw*i+bw/2, w=Math.min(34,bw*0.56), g=gradeOf(k,v);
      svg+='<text x="'+cx+'" y="'+(H-8)+'" text-anchor="middle" class="ax'+(i===kpiMonth?' axsel':'')+'">'+(i+1)+(bw<34&&i!==kpiMonth?'':'월')+'</text>';
      if(v!=null){
        var yy=y(Math.max(v,0)), hh=Math.max(pt+ih-yy,v>0?2:0);
        if(hh>0) svg+='<path d="M'+(cx-w/2)+','+(pt+ih)+'V'+(yy+Math.min(4,hh))+'q0,-4 4,-4h'+(w-8)+'q4,0 4,4V'+(pt+ih)+'Z" fill="'+GCOL[g]+'"'+(i===kpiMonth?'':' fill-opacity=".5"')+'/>';
        else svg+='<line x1="'+(cx-w/2)+'" x2="'+(cx+w/2)+'" y1="'+(pt+ih-1)+'" y2="'+(pt+ih-1)+'" stroke="'+GCOL[g]+'" stroke-width="2"/>';
        if(W>=420||v) svg+='<text x="'+cx+'" y="'+(yy-5)+'" text-anchor="middle" class="vl">'+fmtNum(v,k.unit)+'</text>';
      }
      var tip=(i+1)+'월 · 실적 '+(v==null?'미입력':fmtNum(v,k.unit)+k.unit)+(k.target!=null?' / 목표 '+fmtNum(k.target,k.unit)+k.unit+(v!=null?' · '+GRADE[g][1]:''):'');
      svg+='<rect x="'+(pl+bw*i)+'" y="'+pt+'" width="'+bw+'" height="'+(ih+pb)+'" fill="transparent" data-tip="'+esc(tip)+'"/>';
    });
    if(k.target!=null){ var ty2=y(k.target);
      svg+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+ty2+'" y2="'+ty2+'" stroke="#2A2F3A" stroke-width="1.6" stroke-dasharray="6 4"/>'+
        '<text x="'+(W-pr)+'" y="'+(ty2-5)+'" text-anchor="end" class="tl">목표 '+fmtNum(k.target,k.unit)+'</text>'; }
    el.innerHTML=svg+'</svg>';
  });
}
var rsz; window.addEventListener('resize',function(){ clearTimeout(rsz); rsz=setTimeout(function(){ if((route==='kpi')&&document.querySelector('.chart[data-k]')){drawCharts();bindStrips();} },200); });
function bindStrips(){
  var tip=$('tip');
  document.querySelectorAll('[data-tip]').forEach(function(el){
    function on(){ var b=el.getBoundingClientRect(); tip.textContent=el.dataset.tip; tip.style.left=(b.left+b.width/2)+'px'; tip.style.top=b.top+'px'; tip.classList.remove('hidden'); }
    function off(){ tip.classList.add('hidden'); }
    el.addEventListener('mouseenter',on); el.addEventListener('mouseleave',off);
    el.addEventListener('click',function(){ on(); setTimeout(off,1600); });
  });
}

/* =====================================================================
   공지사항
   ===================================================================== */
function sortedNotices(){ return (D.notices||[]).slice().sort(function(a,b){ var x=String(b.date).localeCompare(String(a.date)); return x||((+b.id||0)-(+a.id||0)); }); }
function isNew(n){ var d=new Date(String(n.date).slice(0,10)); return !isNaN(d)&&(Date.now()-d)<7*864e5; }
function renderNotice(){
  var list=sortedNotices();
  var h='<div class="page-h"><h1>공지사항</h1></div>';
  if(!list.length) h+='<div class="card empty">등록된 공지사항이 없습니다.</div>';
  else {
    var f=list[0];
    h+='<article class="nfeat"><div class="nf-top"><span class="nf-badge">'+(isNew(f)?'NEW':'최신')+'</span>'+(f.pin?'<span class="nf-pin">중요</span>':'')+'<span class="nf-date">'+esc(f.date)+' · '+esc(f.author)+'</span></div>'+
      '<h2 class="nf-title">'+esc(f.title)+'</h2><div class="nf-body esc-nl">'+linkify(f.body)+'</div>'+
      '<div class="nf-act"><button class="btn sm wline" data-share="'+esc(f.id)+'">공유</button>'+(can('writeNotice')?'<button class="btn sm wline" data-del="'+esc(f.id)+'">삭제</button>':'')+'</div></article>';
    if(list.length>1){
      h+='<div class="sec-t">지난 공지 <span class="muted" style="font-weight:500">'+(list.length-1)+'건</span></div><div class="card nboard">';
      list.slice(1).forEach(function(n){ var open=noticeOpen===n.id;
        h+='<div class="nb-row'+(open?' open':'')+'" data-nid="'+esc(n.id)+'"><div class="nb-h">'+(n.pin?'<span class="chip pin">중요</span>':'')+'<b>'+esc(n.title)+'</b><span class="nb-d">'+esc(n.date)+'</span><span class="arr">'+(open?'▲':'▼')+'</span></div>'+
          (open?'<div class="nb-body"><div class="esc-nl">'+linkify(n.body)+'</div><div class="nb-m" data-stop="1"><span class="muted">'+esc(n.author)+'</span><button class="btn sm ghost" data-share="'+esc(n.id)+'">공유</button>'+(can('writeNotice')?'<button class="btn sm ghost" data-del="'+esc(n.id)+'">삭제</button>':'')+'</div></div>':'')+'</div>';
      });
      h+='</div>';
    }
  }
  if(can('writeNotice')) h+='<button class="btn fab" id="nWrite">공지 등록</button>';
  $('main').innerHTML=h;
  if(noticeOpen&&list.length&&noticeOpen!==list[0].id){ var oe=document.querySelector('.nb-row.open'); if(oe) oe.scrollIntoView({block:'center'}); }
  document.querySelectorAll('[data-share]').forEach(function(b){ b.onclick=function(){ var n=list.filter(function(x){return x.id===b.dataset.share;})[0]; var text=shareText(n.title,n.body);
    if(navigator.share) navigator.share({title:n.title,text:text}).catch(function(){}); else { copyText(text); toast('내용이 복사되었습니다.'); } }; });
  document.querySelectorAll('.nb-row').forEach(function(el){ el.onclick=function(e){ if(e.target.closest('[data-stop]')||e.target.closest('a')) return; noticeOpen=noticeOpen===el.dataset.nid?null:el.dataset.nid; renderNotice(); }; });
  document.querySelectorAll('[data-del]').forEach(function(b){ b.onclick=function(){ if(!confirm('해당 공지를 삭제하시겠습니까?')) return;
    call('deleteNotice',token,b.dataset.del).then(function(r){ if(!r.ok){toast(r.message);return;} toast('삭제되었습니다.'); reload('notice'); }); }; });
  if($('nWrite')) $('nWrite').onclick=function(){
    var mdl=modal('<h2>공지 등록</h2><label class="f" for="nT">제목</label><input class="inp" id="nT" maxlength="100">'+
      '<label class="f" for="nB">내용</label><textarea class="inp" id="nB" maxlength="5000" style="min-height:160px" placeholder="내용 입력"></textarea>'+
      '<label class="keep"><input type="checkbox" id="nP"> 중요 공지</label>'+
      '<label class="keep" style="margin-top:-6px"><input type="checkbox" id="nM" checked> 이메일 알림 발송</label>'+
      '<div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="nSend">등록</button></div>');
    $('nSend').onclick=function(){ var t=$('nT').value.trim(), b=$('nB').value.trim(); if(!t||!b){toast('제목과 내용을 입력해 주십시오.');return;}
      this.disabled=true; call('addNotice',token,{title:t,body:b,pin:$('nP').checked,notify:$('nM').checked}).then(function(r){ if(!r.ok){toast(r.message);$('nSend').disabled=false;return;} mdl.close(); noticeOpen=r.id;
        reload('notice'); shareNotice(t,b,r); }); };
  };
}
/* 공지 알림: 메일 결과 + 카카오톡 단톡방 공유 */
function shareText(t,b){ return '['+(D.info['팀명']||'')+' 공지] '+t+'\n\n'+(b.length>300?b.slice(0,300)+'…':b)+'\n\n▶ 홈페이지: '+location.origin+location.pathname+'#notice'; }
function shareNotice(t,b,r){
  var mailMsg=r&&r.mailError?'메일 발송 실패: '+esc(r.mailError):(r&&r.mailed?'<b>'+r.mailed+'명</b>에게 메일이 발송되었습니다.':'이메일 수신을 신청한 회원이 없어 메일은 발송되지 않았습니다.');
  var mdl=modal('<h2>공지가 등록되었습니다</h2><p class="muted" style="margin-top:6px;line-height:1.6">'+mailMsg+'</p>'+
    '<div class="sharebox"><b>카카오톡 공유</b><p class="muted">공지 내용과 홈페이지 주소가 함께 전송됩니다.</p>'+
    '<button class="btn full kakao" id="kShare">카카오톡으로 공유</button><button class="btn sm ghost" id="kCopy" style="margin-top:8px">내용 복사</button></div>'+
    '<div class="acts"><button class="btn ghost" data-close>닫기</button></div>');
  var text=shareText(t,b);
  $('kShare').onclick=function(){ if(navigator.share){ navigator.share({title:t,text:text}).catch(function(){}); } else { copyText(text); toast('내용이 복사되었습니다.'); } };
  $('kCopy').onclick=function(){ copyText(text); toast('내용이 복사되었습니다.'); };
}
function copyText(t){ var old=function(){ var a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }; try{ navigator.clipboard.writeText(t).catch(old); }catch(e){ old(); } }
function linkify(t){ return esc(t).replace(/https?:\/\/[^\s<]+/g,function(u){return '<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>';}); }
function reload(r){ var q=++siteSeq; loading(true); call('getSiteData',token,FIELD?'field':'team').then(function(x){ loading(false); if(q!==siteSeq) return; if(x.ok){ D=compat(x); saveShell(); buildChrome(); } go(r); }).catch(function(){loading(false);toast('화면을 새로 고치지 못했습니다. 잠시 후 다시 시도해 주십시오.');}); }
function modal(inner,opts){
  var m=document.createElement('div'); m.className='modal';
  m.innerHTML='<div class="sheet" role="dialog" aria-modal="true">'+(opts&&opts.nox?'':'<button type="button" class="mx" aria-label="창 닫기">×</button>')+inner+'</div>';
  document.body.appendChild(m);
  var api={el:m,close:function(){m.remove();}};
  if(!(opts&&opts.locked)) m.addEventListener('click',function(e){ if(e.target===m) api.close(); });
  m.querySelectorAll('[data-close]').forEach(function(b){ b.onclick=api.close; });
  /* 오른쪽 위 ×: 아래 닫기·취소 버튼이 있으면 그 버튼을 누른 것과 똑같이 (저장하지 않은 내용 확인 등) */
  var mx=m.querySelector('.mx'); if(mx) mx.onclick=function(){ var b=m.querySelector('#hX,.acts [data-close]'); if(b) b.click(); else api.close(); };
  m.bkClose=api.close; bkSync();
  var f=m.querySelector('input,textarea'); if(f&&!(opts&&opts.nofocus)) setTimeout(function(){f.focus();},50);
  return api;
}

/* =====================================================================
   회원가입 / 비밀번호 변경
   ===================================================================== */
function openSignup(){
  var mdl=modal('<h2>회원가입</h2><p class="muted" style="margin-top:4px;line-height:1.6">관리자 승인 후 이용할 수 있습니다.<br>퓨얼셀팀 직원은 별도 가입 없이 발급받은 계정으로 로그인하시기 바랍니다.</p>'+
    '<label class="f" for="jS">사번</label><input class="inp" id="jS" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="username">'+
    '<label class="f" for="jN">이름</label><input class="inp" id="jN" maxlength="20" autocomplete="name">'+
    '<label class="f" for="jD">소속 (선택)</label><input class="inp" id="jD" maxlength="30" placeholder="회사명 또는 부서명">'+
    '<label class="f" for="jP">비밀번호</label><input class="inp" id="jP" type="password" autocomplete="new-password" placeholder="4자 이상">'+
    '<label class="f" for="jP2">비밀번호 확인</label><input class="inp" id="jP2" type="password" autocomplete="new-password">'+
    '<div class="err" id="jErr"></div><div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="jSend">가입 신청</button></div>');
  $('jSend').onclick=function(){
    var a=$('jS').value.trim(), n=$('jN').value.trim(), d=$('jD').value.trim(), p1=$('jP').value, p2=$('jP2').value;
    if(!a||!n||!p1){$('jErr').textContent='사번, 이름, 비밀번호를 입력해 주십시오.';return;}
    if(p1!==p2){$('jErr').textContent='비밀번호가 일치하지 않습니다.';return;}
    this.disabled=true;
    call('signup',a,n,d,p1).then(function(r){ if(!r.ok){$('jErr').textContent=r.message;$('jSend').disabled=false;return;} mdl.close(); $('err').textContent=''; toast(r.message); alert(r.message); })
      .catch(function(){$('jErr').textContent='서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.';$('jSend').disabled=false;});
  };
}
function openPwChange(forced){
  var mdl=modal('<h2>'+(forced?'비밀번호 변경 안내':'비밀번호 변경')+'</h2>'+
    (forced?'<p class="muted" style="margin-top:4px;line-height:1.6">최초 비밀번호로 로그인하셨습니다. 새 비밀번호를 설정해 주십시오.<br>비밀번호는 암호화되어 저장됩니다.</p>':'')+
    (forced&&lastPw?'':'<label class="f" for="cO">현재 비밀번호</label><input class="inp" id="cO" type="password" autocomplete="current-password">')+
    '<label class="f" for="cN">새 비밀번호</label><input class="inp" id="cN" type="password" autocomplete="new-password" placeholder="4자 이상 (사번과 동일한 값 사용 불가)">'+
    '<label class="f" for="cN2">새 비밀번호 확인</label><input class="inp" id="cN2" type="password" autocomplete="new-password">'+
    '<div class="err" id="cErr"></div><div class="acts"><button class="btn ghost" id="cCancel">'+(forced?'로그아웃':'취소')+'</button><button class="btn" id="cSend">변경</button></div>',{locked:forced,nox:forced});
  $('cCancel').onclick=function(){ mdl.close(); lastPw=''; if(forced) logout(); };
  $('cSend').onclick=function(){
    var o=$('cO')?$('cO').value:lastPw, n1=$('cN').value, n2=$('cN2').value;
    if(!o||!n1){$('cErr').textContent='비밀번호를 입력해 주십시오.';return;}
    if(n1!==n2){$('cErr').textContent='새 비밀번호가 일치하지 않습니다.';return;}
    this.disabled=true;
    call('changePassword',token,o,n1).then(function(r){
      if(!$('cSend')){ toast(r.ok?'비밀번호가 변경되었습니다.':r.message); return; }
      if(!r.ok){ $('cSend').disabled=false; if(r.expired){mdl.close();logout();toast(r.message);return;} $('cErr').textContent=r.message; return; }
      mdl.close(); lastPw=''; toast('비밀번호가 변경되었습니다.'); if(forced) enter();
    }).catch(function(){ if(!$('cErr')) return; $('cErr').textContent='서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.';$('cSend').disabled=false;});
  };
}

/* =====================================================================
   관리 (회원·권한) — '회원 관리' 권한이 있는 사람만
   ===================================================================== */
function admHead(){ return '<h1>회원 관리</h1>'+(sheetUrl()?'<a class="btn ghost wt on" href="'+esc(sheetUrl())+'" target="_blank" rel="noopener">'+ICON.sheet+'구글 시트 열기</a>':''); }
function admUsers(){ return '회원 목록'+(D.pendingUsers?' ('+D.pendingUsers+' 대기)':''); }
function renderAdmin(){
  var h='<div class="page-h">'+admHead()+'</div>'+
    '<div class="filters" id="aTabs">'+[['users',admUsers()],['add','직원 등록'],['roles','권한 설정']].map(function(t){
      return '<button data-at="'+t[0]+'" class="'+(adminTab===t[0]?'on':'')+'">'+t[1]+'</button>';}).join('')+'</div><div id="aBody"><div class="card empty">불러오는 중…</div></div><div id="bkB"></div>';
  $('main').innerHTML=h; bkDraw();
  document.querySelectorAll('[data-at]').forEach(function(b){ b.onclick=function(){ adminTab=b.dataset.at; renderAdmin(); }; });
  call('listUsers',token).then(function(r){
    if(!$('aBody')) return;
    if(!r.ok){ $('aBody').innerHTML='<div class="card empty">'+esc(r.message)+'</div>'; return; }
    adminData=r; ({users:adminUsers,add:adminAdd,roles:adminRoles})[adminTab]();
  }).catch(function(){ if($('aBody')) $('aBody').innerHTML='<div class="card empty">불러오지 못했습니다.</div>'; });
}
function bkDraw(){
  call('getBackup',token).then(function(r){ var el=$('bkB'); if(!el||!r.ok) return;
    var old=!r.last||(new Date()-new Date(r.last.replace(' ','T')))>3*864e5;
    el.innerHTML='<div class="card bk-c'+(r.err||(r.last&&old)?' bad':'')+'"><div><b>자동 백업</b><span>'+(r.last?'마지막 '+esc(r.last)+' · '+r.n+'개 보관':'아직 없음')+(r.err?' · 최근 백업 실패':'')+'</span><small>하루 한 번 시트 전체를 구글 드라이브에 복사하고 '+r.keep+'일 보관합니다.</small></div><div class="bk-b"><button class="btn sm" id="bkN">지금 백업</button>'+(r.url?'<a class="btn sm ghost" href="'+esc(r.url)+'" target="_blank" rel="noopener">백업 폴더</a>':'')+'</div></div>';
    $('bkN').onclick=function(){ var b=this; b.disabled=true; b.textContent='백업 중…'; call('backupDaily',token,true).then(function(x){ toast(x.ok?'백업했습니다.':x.message); },function(){ toast('백업 결과를 확인하지 못했습니다. 인터넷 연결을 확인하십시오.'); }).then(bkDraw); };
  }).catch(function(){});
}
var userFilter='전체', userQ='';
function adminUsers(){
  var A=adminData, roleOpts=A.roles.map(function(r){return r.name;}).filter(function(n){return n!=='게스트';});
  var list=A.users.filter(function(u){ return (userFilter==='전체'||u.status===userFilter) && (!userQ||(u.sabun+' '+u.name+' '+u.dept+' '+u.role).indexOf(userQ)>=0); });
  list.sort(function(a,b){ return (a.status==='승인대기'?0:1)-(b.status==='승인대기'?0:1); });
  var h='<div class="org-tools"><input id="uQ" type="search" placeholder="사번, 이름, 소속 검색" value="'+esc(userQ)+'"></div><div class="filters">'+
    ['전체','승인대기','승인','중지'].map(function(s){ var n=s==='전체'?A.users.length:A.users.filter(function(u){return u.status===s;}).length;
      return '<button data-uf="'+s+'" class="'+(userFilter===s?'on':'')+'">'+s+' '+n+'</button>'; }).join('')+'</div>';
  if(!list.length) h+='<div class="card empty">검색 결과가 없습니다.</div>';
  list.forEach(function(u){
    h+='<div class="card urow'+(u.status==='승인대기'?' wait':'')+'" data-s="'+esc(u.sabun)+'"><div class="u-top"><div><b>'+esc(u.name)+'</b> <span class="muted">'+esc(u.sabun)+(u.dept?' · '+esc(u.dept):'')+'</span>'+
      (u.me?' <span class="chip st-N">나</span>':'')+(u.initial?' <span class="chip st-Y" title="최초 비밀번호 미변경">비밀번호 미변경</span>':'')+'</div>'+
      '<div class="muted">'+(u.last?'최근 로그인 '+esc(/^\d{4}/.test(u.last)||isNaN(new Date(u.last))?String(u.last).slice(0,16):ymd(new Date(u.last))):'로그인 기록 없음')+'</div></div>'+
      '<div class="u-ctl"><label>권한 <select data-f="role">'+(roleOpts.indexOf(u.role)<0?'<option>'+esc(u.role)+'</option>':'')+roleOpts.map(function(o){return '<option'+(o===u.role?' selected':'')+'>'+esc(o)+'</option>';}).join('')+'</select></label>'+
      '<label>상태 <select data-f="status">'+['승인','승인대기','중지'].map(function(o){return '<option'+(o===u.status?' selected':'')+'>'+o+'</option>';}).join('')+'</select></label>'+
      '<label>소속 <input data-f="dept" value="'+esc(u.dept||'')+'" maxlength="30"></label>'+
      '<label class="u-chat'+(u.role==='관리자'?'':' hidden')+'"><input type="checkbox" data-f="chat"'+(u.chat?' checked':'')+'> 대화창 사용</label>'+
      '<div class="u-btn">'+(u.status==='승인대기'?'<button class="btn sm" data-a="approve">승인</button>':'')+'<button class="btn sm" data-a="save">저장</button><button class="btn sm ghost" data-a="reset">비밀번호 초기화</button>'+(u.me?'':'<button class="btn sm ghost danger" data-a="del">삭제</button>')+'</div></div></div>';
  });
  $('aBody').innerHTML=h;
  $('uQ').oninput=function(){ userQ=this.value.trim(); var pos=this.selectionStart; adminUsers(); var q=$('uQ'); q.focus(); try{q.setSelectionRange(pos,pos);}catch(e){} };
  document.querySelectorAll('[data-uf]').forEach(function(b){ b.onclick=function(){ userFilter=b.dataset.uf; adminUsers(); }; });
  document.querySelectorAll('.urow [data-f="role"]').forEach(function(s){ s.onchange=function(){ s.closest('.urow').querySelector('.u-chat').classList.toggle('hidden',s.value!=='관리자'); }; });
  document.querySelectorAll('.urow [data-a]').forEach(function(b){ b.onclick=function(){
    var row=b.closest('.urow'), sab=row.dataset.s, u=A.users.filter(function(x){return x.sabun===sab;})[0];
    function val(f){ return row.querySelector('[data-f="'+f+'"]').value; }
    var a=b.dataset.a;
    if(a==='approve'||a==='save'){
      var d={name:u.name,role:val('role'),status:a==='approve'?'승인':val('status'),dept:val('dept'),chat:val('role')==='관리자'&&row.querySelector('[data-f="chat"]').checked};
      call('saveUser',token,sab,d).then(done(a==='approve'?u.name+'님의 가입이 승인되었습니다.':'저장되었습니다.'));
    } else if(a==='reset'){
      var pw=prompt(u.name+'님의 임시 비밀번호를 입력하십시오. (4자 이상)'); if(!pw) return;
      call('resetPassword',token,sab,pw).then(done('비밀번호가 초기화되었습니다.'));
    } else if(a==='del'){
      if(!confirm(u.name+'('+sab+') 계정을 삭제하시겠습니까?')) return;
      call('deleteUser',token,sab).then(done('삭제되었습니다.'));
    }
  }; });
  function done(msg){ return function(r){ if(!r.ok){toast(r.message);return;} toast(msg); reloadAdmin(); }; }
}
function reloadAdmin(){ call('getSiteData',token).then(function(x){ if(x.ok){D=compat(x);buildChrome();document.querySelectorAll('[data-r]').forEach(function(a){a.classList.toggle('on',a.dataset.r==='admin');});} renderAdmin(); }); }
function adminAdd(){
  var roleOpts=adminData.roles.map(function(r){return r.name;}).filter(function(n){return n!=='게스트';});
  $('aBody').innerHTML='<div class="card"><h2>직원 등록</h2><p class="muted" style="margin-top:4px;line-height:1.6">최초 로그인 시 비밀번호 변경 화면이 표시됩니다.</p>'+
    '<div class="fgrid"><div><label class="f" for="aS">사번</label><input class="inp" id="aS" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false"></div>'+
    '<div><label class="f" for="aN">이름</label><input class="inp" id="aN" maxlength="20"></div>'+
    '<div><label class="f" for="aD">소속</label><input class="inp" id="aD" maxlength="30" value="'+esc(D.info['팀명']||'')+'"></div>'+
    '<div><label class="f" for="aR">권한</label><select class="inp" id="aR">'+roleOpts.map(function(o){return '<option'+(o==='직원'?' selected':'')+'>'+esc(o)+'</option>';}).join('')+'</select></div>'+
    '<div><label class="f" for="aP">최초 비밀번호</label><input class="inp" id="aP" placeholder="4자 이상"></div></div>'+
    '<div class="err" id="aErr" style="text-align:left"></div><button class="btn" id="aSend" style="margin-top:6px">등록</button></div>'+
    '<div class="card"><h2>일괄 등록</h2><p class="muted" style="margin-top:6px;line-height:1.7">구글 시트 [사용자] 탭에 아래 순서로 입력<br>A 사번 · B 최초 비밀번호 · C 이름 · D 권한(직원) · E 상태(승인) · F 소속</p></div>';
  $('aSend').onclick=function(){
    var d={sabun:$('aS').value.trim(),name:$('aN').value.trim(),dept:$('aD').value.trim(),role:$('aR').value,pw:$('aP').value.trim()};
    if(!d.sabun||!d.name||!d.pw){$('aErr').textContent='사번, 이름, 최초 비밀번호를 입력해 주십시오.';return;}
    this.disabled=true;
    call('addUser',token,d).then(function(r){ $('aSend').disabled=false; if(!r.ok){$('aErr').textContent=r.message;return;}
      toast(d.name+'님이 등록되었습니다.'); ['aS','aN','aP'].forEach(function(i){$(i).value='';}); $('aErr').textContent=''; adminData=null; call('listUsers',token).then(function(x){if(x.ok)adminData=x;}); });
  };
}
function adminRoles(){
  var A=adminData, P=A.perms, R=JSON.parse(JSON.stringify(A.roles));
  function draw(){
    var h='<div class="card"><h2>권한 설정</h2><p class="muted" style="margin:4px 0 12px;line-height:1.6">권한별 이용 메뉴를 설정합니다. 게스트 권한을 모두 해제하면 게스트 로그인이 중지됩니다. 재고실사·잠재위험·자료실·사진 전달은 현장 앱 메뉴입니다.</p>'+
      '<div class="tscroll"><table class="kt rt"><thead><tr><th class="c1">권한</th>'+P.map(function(p){return '<th>'+esc(p[0]==='home'?'홈 화면':p[0]==='hazard'?'현장 등록 · 지게차':p[1].replace('건의함','개선 제안').replace('건의','제안'))+'</th>';}).join('')+'<th>설명</th><th></th></tr></thead><tbody>';
    R.forEach(function(r,i){
      var fixed=r.name==='게스트';
      h+='<tr><th class="i"><input data-rn="'+i+'" value="'+esc(r.name)+'" maxlength="20"'+(fixed?' disabled':'')+'></th>'+
        P.map(function(p){ var gd=r.name==='게스트'&&['library','phone','transfer','post','writePraise','writeLibrary','writeNotice','writeSchedule','answer','report','users','stock','stockAdmin','hazard'].indexOf(p[0])>=0,
            ad=r.name!=='관리자'&&ADMIN_ONLY.indexOf(p[0])>=0, on=r.perms[p[0]]&&!gd&&!ad;
          return '<td><input type="checkbox" data-ri="'+i+'" data-p="'+p[0]+'"'+(on?' checked':'')+(gd||ad?' disabled title="'+(ad?'관리자 전용':'게스트 사용 불가')+'"':'')+'></td>'; }).join('')+
        '<td><input data-rd="'+i+'" value="'+esc(r.desc||'')+'" maxlength="100" class="rdesc"></td><td>'+(fixed?'':'<button class="btn sm ghost danger" data-rx="'+i+'">삭제</button>')+'</td></tr>';
    });
    h+='</tbody></table></div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm ghost" id="rAdd">+ 권한 추가</button><button class="btn sm" id="rSave">저장</button></div>'+
      '<p class="muted" style="margin-top:10px;line-height:1.6">· <b>연락처</b>: 조직도의 전화번호 · <b>제안 답변</b>: 답변·상태 변경·숨김 · <b>회원 관리</b>: 이 화면</p></div>';
    $('aBody').innerHTML=h;
    document.querySelectorAll('[data-ri]').forEach(function(c){ c.onchange=function(){ R[+c.dataset.ri].perms[c.dataset.p]=c.checked; }; });
    document.querySelectorAll('[data-rn]').forEach(function(c){ c.oninput=function(){ R[+c.dataset.rn].name=c.value.trim(); }; });
    document.querySelectorAll('[data-rd]').forEach(function(c){ c.oninput=function(){ R[+c.dataset.rd].desc=c.value; }; });
    document.querySelectorAll('[data-rx]').forEach(function(b){ b.onclick=function(){ R.splice(+b.dataset.rx,1); draw(); }; });
    $('rAdd').onclick=function(){ var p={}; P.forEach(function(x){p[x[0]]=false;}); p.home=p.kpi=p.org=p.notice=true; R.push({name:'새 권한',desc:'',perms:p}); draw(); };
    $('rSave').onclick=function(){ this.disabled=true; call('saveRoles',token,R).then(function(r){ if(!r.ok){toast(r.message);$('rSave').disabled=false;return;} toast('권한이 저장되었습니다.'); reloadAdmin(); }); };
  }
  draw();
}

/* =====================================================================
   내 정보 (이메일 · 공지 메일 · 비밀번호)
   ===================================================================== */
function openMyInfo(){
  if(D.cached){ toast('자료를 불러온 뒤 이용할 수 있습니다.'); return; }
  var me=D.me||{email:'',mail:false};
  var mdl=modal('<h2>내 정보</h2><p class="muted" style="margin-top:4px">'+esc(D.user.name)+' · '+esc(D.user.role)+'</p>'+
    '<label class="f" for="mE">이메일</label><input class="inp" id="mE" type="email" value="'+esc(me.email)+'" placeholder="name@example.com">'+
    '<label class="keep"><input type="checkbox" id="mM"'+(me.mail?' checked':'')+'> 공지사항 이메일 수신</label>'+
    '<div class="err" id="mErr"></div><div class="acts"><button class="btn ghost" id="mPw">비밀번호 변경</button><button class="btn" id="mSave">저장</button></div>'+
    '<button class="btn ghost full danger" id="mOut" style="margin-top:10px;height:46px">로그아웃</button>');
  $('mPw').onclick=function(){ mdl.close(); openPwChange(false); };
  $('mOut').onclick=function(){ mdl.close(); logout(); };
  $('mSave').onclick=function(){ var e=$('mE').value.trim(), on=$('mM').checked; this.disabled=true;
    call('saveMyInfo',token,{email:e,mail:on}).then(function(r){ if(!D) return; if(!r.ok){ if(!$('mErr')){ toast(r.message); return; } $('mErr').textContent=r.message;$('mSave').disabled=false;return;}
      D.me={email:e,mail:on&&!!e}; mdl.close(); toast('저장되었습니다.'); }); };
}

/* =====================================================================
   일정 (달력) — 보기: '일정 보기' 권한 / 쓰기: '일정 작성' 권한
   ===================================================================== */
var calY=null, calM=null, calSel=null;
/* 공휴일 (우주항공청 월력요항 기준) — 해가 바뀌면 여기에 다음 해를 추가 */
var HOL={'2026-01-01':'신정','2026-02-16':'설날 연휴','2026-02-17':'설날','2026-02-18':'설날 연휴','2026-03-01':'삼일절','2026-03-02':'대체공휴일','2026-05-01':'노동절','2026-05-05':'어린이날','2026-05-24':'부처님오신날','2026-05-25':'대체공휴일','2026-06-03':'지방선거','2026-06-06':'현충일','2026-07-17':'제헌절','2026-08-15':'광복절','2026-08-17':'대체공휴일','2026-09-24':'추석 연휴','2026-09-25':'추석','2026-09-26':'추석 연휴','2026-10-03':'개천절','2026-10-05':'대체공휴일','2026-10-09':'한글날','2026-12-25':'성탄절',
  '2027-01-01':'신정','2027-02-06':'설날 연휴','2027-02-07':'설날','2027-02-08':'설날 연휴','2027-02-09':'대체공휴일','2027-03-01':'삼일절','2027-05-01':'노동절','2027-05-03':'대체공휴일','2027-05-05':'어린이날','2027-05-13':'부처님오신날','2027-06-06':'현충일','2027-07-17':'제헌절','2027-07-19':'대체공휴일','2027-08-15':'광복절','2027-08-16':'대체공휴일','2027-09-14':'추석 연휴','2027-09-15':'추석','2027-09-16':'추석 연휴','2027-10-03':'개천절','2027-10-04':'대체공휴일','2027-10-09':'한글날','2027-10-11':'대체공휴일','2027-12-25':'성탄절','2027-12-27':'대체공휴일'};
function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function fmtRange(e){ var a=e.start.slice(5).replace('-','/'), b=e.end.slice(5).replace('-','/'); return (e.start===e.end?a:a+'~'+b)+(e.time?' '+e.time:''); }
function renderSchedule(){
  var now=new Date(); if(calY==null){calY=now.getFullYear();calM=now.getMonth();}
  var first=new Date(calY,calM,1), startDow=first.getDay(), days=new Date(calY,calM+1,0).getDate(), today=ymd(now);
  var ev=D.events||[];
  function on(d){ return ev.filter(function(e){return e.start<=d&&e.end>=d;}); }
  var h='<div class="page-h"><h1>일정</h1></div>';
  h+='<div class="calwrap"><section class="card cal"><div class="cal-bar"><button id="cPrev" aria-label="이전 달">'+CHEV_L+'</button><b>'+calY+'년 '+(calM+1)+'월</b><button id="cNext" aria-label="다음 달">'+CHEV_R+'</button><button class="td" id="cToday">오늘</button>'+
    '<div class="legend">'+D.config.eventCategories.map(function(c){return '<span><i class="ev-'+esc(c)+'"></i>'+esc(c)+'</span>';}).join('')+'</div></div>'+
    '<div class="cal-h">'+DOW.map(function(d,i){return '<div class="'+(i===0?'d0':i===6?'d6':'')+'">'+d+'</div>';}).join('')+'</div>';
  var weeks=Math.ceil((startDow+days)/7);
  for(var w=0;w<weeks;w++){
    var wd=[0,1,2,3,4,5,6].map(function(i){ return new Date(calY,calM,1-startDow+w*7+i); }), ws=wd.map(ymd), more=[0,0,0,0,0,0,0], lanes=[], bars='';
    ev.filter(function(e){ return e.start<=ws[6]&&e.end>=ws[0]; }).sort(function(a,b){ return a.start<b.start?-1:a.start>b.start?1:a.end>b.end?-1:1; }).forEach(function(e){
      var a=0,b=6; while(ws[a]<e.start) a++; while(ws[b]>e.end) b--;
      var L=0; while(lanes[L]!=null&&lanes[L]>=a) L++;
      lanes[L]=b;
      if(L>2){ for(var k=a;k<=b;k++) more[k]++; return; }
      bars+='<span class="ev ev-'+esc(e.category)+(a===b?' one':'')+(e.start<ws[0]?' cl':'')+(e.end>ws[6]?' cr':'')+'" style="grid-column:'+(a+1)+'/'+(b+2)+';grid-row:'+(L+2)+'" title="'+esc(e.title)+'"><span>'+esc(e.title)+'</span></span>';
    });
    h+='<div class="wk">'+wd.map(function(d,i){ var hol=HOL[ws[i]];
      return '<button class="cd'+(d.getMonth()!==calM?' out':'')+(ws[i]===today?' today':'')+(ws[i]===calSel?' sel':'')+(i===0||hol?' d0':i===6?' d6':'')+'" style="grid-column:'+(i+1)+'" data-day="'+ws[i]+'"><span class="dn">'+d.getDate()+'</span>'+(hol?'<span class="hol">'+hol+'</span>':'')+'</button>'; }).join('')+bars+
      more.map(function(n,i){ return n?'<span class="evm" style="grid-column:'+(i+1)+'">+'+n+'건</span>':''; }).join('')+'</div>';
  }
  h+='</section>';
  var mk=calY+'-'+String(calM+1).padStart(2,'0');
  var showList=calSel?on(calSel):ev.filter(function(e){return e.end>=mk+'-01'&&e.start<=mk+'-31';});
  showList.sort(function(a,b){return a.start<b.start?-1:1;});
  var sd=calSel?calSel.split('-'):null;
  h+='<section class="card evlist"><div class="hc-h"><b>'+(sd?(+sd[1])+'월 '+(+sd[2])+'일 ('+DOW[new Date(+sd[0],+sd[1]-1,+sd[2]).getDay()]+')':(calM+1)+'월 일정')+'</b>'+(sd?'<a href="#" id="cAll">월 전체</a>':'<span class="muted">'+showList.length+'건</span>')+'</div>';
  if(!showList.length) h+='<div class="empty">등록된 일정이 없습니다.</div>';
  showList.forEach(function(e){ var d=e.start.split('-'), meta=[e.category,e.start!==e.end?fmtRange({start:e.start,end:e.end}):'',e.time,e.place].filter(Boolean);
    h+='<div class="evrow" data-eid="'+esc(e.id)+'"><span class="evd2"><b>'+(+d[1])+'/'+(+d[2])+'</b><small>'+DOW[new Date(+d[0],+d[1]-1,+d[2]).getDay()]+'</small></span><i class="evc ev-'+esc(e.category)+'"></i><div class="evx"><b>'+esc(e.title)+'</b><small>'+meta.map(esc).join(' · ')+'</small>'+
      (e.memo?'<p class="esc-nl">'+esc(e.memo)+'</p>':'')+
      (can('writeSchedule')?'<div class="evact"><button class="lnk" data-ee="'+esc(e.id)+'">수정</button><button class="lnk" data-ed="'+esc(e.id)+'">삭제</button></div>':'')+'</div></div>';
  });
  h+='</section></div>';
  if(can('writeSchedule')) h+='<button class="btn fab" id="evAdd">일정 등록</button>';
  $('main').innerHTML=h;
  $('cPrev').onclick=function(){ calM--; if(calM<0){calM=11;calY--;} calSel=null; renderSchedule(); };
  $('cNext').onclick=function(){ calM++; if(calM>11){calM=0;calY++;} calSel=null; renderSchedule(); };
  $('cToday').onclick=function(){ calY=now.getFullYear(); calM=now.getMonth(); calSel=today; renderSchedule(); };
  if($('cAll')) $('cAll').onclick=function(e){ e.preventDefault(); e.stopPropagation(); calSel=null; renderSchedule(); };
  document.querySelectorAll('[data-day]').forEach(function(b){ b.onclick=function(){ calSel=calSel===b.dataset.day?null:b.dataset.day; renderSchedule(); }; });
  if($('evAdd')) $('evAdd').onclick=function(){ eventForm({start:calSel||today,end:calSel||today,category:'교육'}); };
  document.querySelectorAll('[data-ee]').forEach(function(b){ b.onclick=function(){ eventForm(ev.filter(function(x){return x.id===b.dataset.ee;})[0]); }; });
  document.querySelectorAll('[data-ed]').forEach(function(b){ b.onclick=function(){ if(!confirm('해당 일정을 삭제하시겠습니까?')) return;
    call('deleteEvent',token,b.dataset.ed).then(function(r){ if(!r.ok){toast(r.message);return;} toast('삭제되었습니다.'); reload('schedule'); }); }; });
}
function eventForm(e){
  var mdl=modal('<h2>'+(e.id?'일정 수정':'일정 등록')+'</h2>'+
    '<label class="f" for="eT">제목</label><input class="inp" id="eT" maxlength="60" value="'+esc(e.title||'')+'">'+
    '<label class="f" for="eC">분류</label><select class="inp" id="eC">'+D.config.eventCategories.map(function(c){return '<option'+(c===e.category?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select>'+
    '<div class="fgrid"><div><label class="f" for="eS">시작일</label><input class="inp" id="eS" type="date" value="'+esc(e.start)+'"></div><div><label class="f" for="eE">종료일</label><input class="inp" id="eE" type="date" value="'+esc(e.end)+'"></div></div>'+
    '<div class="fgrid"><div><label class="f" for="eH">시간 (선택)</label><input class="inp" id="eH" maxlength="30" placeholder="예: 09:00~11:00" value="'+esc(e.time||'')+'"></div><div><label class="f" for="eP">장소 (선택)</label><input class="inp" id="eP" maxlength="40" value="'+esc(e.place||'')+'"></div></div>'+
    '<label class="f" for="eMm">메모 (선택)</label><textarea class="inp" id="eMm" maxlength="500">'+esc(e.memo||'')+'</textarea>'+
    '<div class="err" id="eErr"></div><div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="eSave">저장</button></div>');
  $('eS').onchange=function(){ if(!$('eE').value||$('eE').value<this.value) $('eE').value=this.value; };
  $('eSave').onclick=function(){ var d={id:e.id,title:$('eT').value.trim(),category:$('eC').value,start:$('eS').value,end:$('eE').value||$('eS').value,time:$('eH').value.trim(),place:$('eP').value.trim(),memo:$('eMm').value.trim()};
    if(!d.title||!d.start){$('eErr').textContent='제목과 날짜를 입력해 주십시오.';return;}
    this.disabled=true; call('addEvent',token,d).then(function(r){ if(!r.ok){$('eErr').textContent=r.message;$('eSave').disabled=false;return;} mdl.close(); calSel=d.start; var t=d.start.split('-'); calY=+t[0]; calM=+t[1]-1; toast('저장되었습니다.'); reload('schedule'); }); };
}

/* =====================================================================
   자료실 (게시판형) — 목록 → 누르면 그 자료만 보기
   ===================================================================== */
var libCat='전체', libQ='', libOpen=null;
function fsize(n){ return n>1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB'; }
function renderLibrary(){
  var list=D.library||[];
  if(libOpen){ var it=list.filter(function(x){return x.id===libOpen;})[0]; if(it) return libDetail(it); libOpen=null; }
  var h='<div class="page-h"><h1>자료실</h1></div>';
  h+='<div class="org-tools"><input id="lQ" type="search" placeholder="제목, 내용 검색" value="'+esc(libQ)+'"></div>';
  h+='<div class="filters">'+['전체'].concat(D.config.libCategories).map(function(c){ var n=c==='전체'?list.length:list.filter(function(x){return x.category===c;}).length;
    return '<button data-lc="'+esc(c)+'" class="'+(libCat===c?'on':'')+'">'+esc(c)+' '+n+'</button>'; }).join('')+'</div>';
  var rows=list.filter(function(x){ return (libCat==='전체'||x.category===libCat)&&(!libQ||(x.title+' '+x.body).indexOf(libQ)>=0); });
  h+='<div class="card board"><div class="brow bh"><span class="bn">번호</span><span class="bc">분류</span><span class="bt">제목</span><span class="ba">작성자</span><span class="bd">등록일</span></div>';
  if(!rows.length) h+='<div class="empty">등록된 자료가 없습니다.</div>';
  rows.forEach(function(x){
    h+='<a class="brow" href="#library" data-lib="'+esc(x.id)+'"><span class="bn">'+esc(x.id)+'</span><span class="bc"><span class="chip st-N">'+esc(x.category)+'</span></span>'+
      '<span class="bt">'+esc(x.title)+(x.files.length?' <em class="clip">'+ICON.clip+x.files.length+'</em>':'')+(x.link?' <em class="clip">'+ICON.link+'</em>':'')+'</span><span class="ba">'+esc(x.author)+'</span><span class="bd">'+esc(x.date)+'</span></a>';
  });
  h+='</div>';
  if(can('writeLibrary')) h+='<button class="btn fab" id="lWrite">자료 등록</button>';
  $('main').innerHTML=h;
  $('lQ').oninput=function(){ libQ=this.value.trim(); var pos=this.selectionStart; renderLibrary(); $('lQ').focus(); try{$('lQ').setSelectionRange(pos,pos);}catch(e){} };
  document.querySelectorAll('[data-lc]').forEach(function(b){ b.onclick=function(){ libCat=b.dataset.lc; renderLibrary(); }; });
  document.querySelectorAll('[data-lib]').forEach(function(a){ a.onclick=function(e){ e.preventDefault(); e.stopPropagation(); libOpen=a.dataset.lib; renderLibrary(); window.scrollTo(0,0); }; });
  if($('lWrite')) $('lWrite').onclick=libForm;
}
function libDetail(x){
  var h='<div class="page-h"><a href="#library" id="lBack" class="back">‹ 목록</a></div><div class="card ldet">'+
    '<div class="muted"><span class="chip st-N">'+esc(x.category)+'</span> No.'+esc(x.id)+'</div><h1>'+esc(x.title)+'</h1>'+
    '<div class="post-m"><span>'+esc(x.author)+'</span><span>'+esc(x.date)+'</span></div>'+
    (x.body?'<div class="post-body esc-nl">'+linkify(x.body)+'</div>':'');
  if(x.files.length){ h+='<div class="files"><b>첨부파일</b>'+x.files.map(function(f){ var t=fileType(f.name);
    return '<div class="frow2"><button class="frow fprev" data-pv="'+esc(f.id)+'"><i class="fic fic-'+t.k+'">'+t.l+'</i><span>'+esc(f.name)+'</span><small>'+fsize(f.size)+'</small><em>'+(t.pv?'미리보기':'열기')+'</em></button>'+
      '<button class="fdl" data-fid="'+esc(f.id)+'" title="내려받기" aria-label="'+esc(f.name)+' 내려받기">'+ICON.install+'</button></div>'; }).join('')+'</div>'; }
  if(x.link) h+='<div class="files"><b>링크</b><a class="frow" href="'+esc(x.link)+'" target="_blank" rel="noopener"><span>'+esc(x.link.length>60?x.link.slice(0,60)+'…':x.link)+'</span><em>열기</em></a></div>';
  if(can('writeLibrary')) h+='<div style="text-align:right;margin-top:14px"><button class="btn sm ghost danger" id="lDel">자료 삭제</button></div>';
  h+='</div>';
  $('main').innerHTML=h;
  $('lBack').onclick=function(e){ e.preventDefault(); e.stopPropagation(); libOpen=null; renderLibrary(); };
  document.querySelectorAll('[data-fid]').forEach(function(b){ b.onclick=function(){
    loading(true); call('getLibraryFile',token,x.id,b.dataset.fid).then(function(r){ loading(false);
      if(!r.ok){toast(r.message);return;}
      var bin=atob(r.data), arr=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
      var url=URL.createObjectURL(new Blob([arr],{type:r.mime})), a=document.createElement('a'); a.href=url; a.download=r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},4000);
    }).catch(function(){loading(false);toast('다운로드하지 못했습니다. 잠시 후 다시 시도해 주십시오.');}); }; });
  document.querySelectorAll('[data-pv]').forEach(function(b){ b.onclick=function(){ var f=x.files.filter(function(y){return y.id===b.dataset.pv;})[0]; openLibViewer(x,f); }; });
  if($('lDel')) $('lDel').onclick=function(){
    var canTrash=can('users')||(D.user&&D.user.name===x.author), nf=x.files.length;
    var md=modal('<h2>자료 삭제</h2><p class="muted" style="margin:4px 0 14px">「'+esc(x.title)+'」</p>'+
      '<button class="dopt" id="dHide"><b>목록에서 삭제</b><span>'+(nf?'첨부파일 '+nf+'개는 구글 드라이브 「내린 자료」 폴더에 보관됩니다.':'홈페이지 목록에서 삭제됩니다.')+'</span></button>'+
      (nf?'<button class="dopt danger" id="dTrash"'+(canTrash?'':' disabled')+'><b>파일까지 삭제</b><span>'+(canTrash?'첨부파일 '+nf+'개를 드라이브 휴지통으로 이동합니다. 30일 후 영구 삭제됩니다.':'관리자 또는 작성자만 가능합니다.')+'</span></button>':'')+
      '<div class="acts"><button class="btn ghost" data-close>취소</button></div>');
    function done(r,msg){ if(!r.ok){toast(r.message);return;} md.close(); libOpen=null; toast(msg); reload('library'); }
    $('dHide').onclick=function(){ this.disabled=true; call('deleteLibrary',token,x.id).then(function(r){ done(r,r.moved?'삭제되었습니다. 첨부파일은 「내린 자료」 폴더에 보관됩니다.':'삭제되었습니다.'); }); };
    if($('dTrash')) $('dTrash').onclick=function(){ if(!confirm('첨부파일 '+nf+'개를 삭제하시겠습니까?\n30일 이내에는 드라이브 휴지통에서 복원할 수 있습니다.')) return; this.disabled=true;
      call('deleteLibrary',token,x.id,'trash').then(function(r){ done(r,'삭제되었습니다. (파일 '+(r.trashed||0)+'개 → 드라이브 휴지통)'); }); };
  };
}
/* ---------- 자료실 미리보기 ---------- */
function fileType(n){ var e=(String(n).match(/\.([a-z0-9]+)$/i)||[])[1]; e=e?e.toLowerCase():'';
  if(/^(jpe?g|png|gif|webp|bmp)$/.test(e)) return {k:'img',l:'IMG',pv:true};
  if(e==='pdf') return {k:'pdf',l:'PDF',pv:true};
  if(/^(xls|xlsx|xlsm|csv|ods)$/.test(e)) return {k:'xls',l:'XLS',pv:true};
  if(/^(doc|docx|rtf|odt)$/.test(e)) return {k:'doc',l:'DOC',pv:true};
  if(/^(ppt|pptx|odp)$/.test(e)) return {k:'ppt',l:'PPT',pv:true};
  if(/^(txt|log|md)$/.test(e)) return {k:'txt',l:'TXT',pv:true};
  if(e==='hwp'||e==='hwpx') return {k:'hwp',l:'HWP',pv:false};
  return {k:'etc',l:(e||'FILE').slice(0,4).toUpperCase(),pv:false}; }
function b64Bytes(d){ var bin=atob(d), arr=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i); return arr; }
var pdfjsP=null;
function loadPdfJs(){
  if(pdfjsP) return pdfjsP;
  pdfjsP=new Promise(function(ok,no){ if(window.pdfjsLib) return ok(window.pdfjsLib);
    var sc=document.createElement('script'); sc.src='vendor/pdfjs/pdf.min.js';
    sc.onload=function(){ window.pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.js'; ok(window.pdfjsLib); };
    sc.onerror=function(){ pdfjsP=null; no(new Error('pdf.js')); }; document.head.appendChild(sc); });
  return pdfjsP;
}
function openLibViewer(item,f){
  var t=fileType(f.name), zoom=1, pdfDoc=null;
  var w=document.createElement('div'); w.className='lv'; w.id='lv';
  w.innerHTML='<div class="lv-h"><button class="lv-x" id="lvX" aria-label="닫기">‹</button><div class="lv-n"><b>'+esc(f.name)+'</b><small id="lvInfo">'+fsize(f.size)+'</small></div>'+
    '<div class="lv-z hidden" id="lvZ"><button id="lvZo" aria-label="작게">−</button><button id="lvZi" aria-label="크게">＋</button></div><button class="btn sm" id="lvDl" title="내려받기">'+ICON.install+'<span class="lv-dlt">다운로드</span></button></div>'+
    '<div class="lv-b" id="lvB"><div class="lv-msg"><div class="spin"></div>'+(t.k==='xls'||t.k==='doc'||t.k==='ppt'?'문서를 변환하고 있습니다. (최초 1회 약 10초 소요)':'불러오는 중…')+'</div></div>';
  document.body.appendChild(w); document.body.classList.add('noscroll');
  function close(){ w.remove(); document.body.classList.remove('noscroll'); if(pdfDoc) try{pdfDoc.destroy();}catch(e){} document.removeEventListener('keydown',esc_); }
  function esc_(e){ if(e.key==='Escape') close(); }
  document.addEventListener('keydown',esc_);
  $('lvX').onclick=close;
  $('lvDl').onclick=function(){ var bt=this; bt.disabled=true; call('getLibraryFile',token,item.id,f.id).then(function(r){ bt.disabled=false; if(!r.ok){toast(r.message);return;} saveBlob({blob:new Blob([b64Bytes(r.data)],{type:r.mime}),name:r.name}); }).catch(function(){ bt.disabled=false; toast('다운로드하지 못했습니다. 잠시 후 다시 시도해 주십시오.'); }); };
  var B=$('lvB');
  function none(msg){ B.innerHTML='<div class="lv-msg"><div class="lv-big fic-'+t.k+'">'+t.l+'</div><p>'+esc(msg||'미리보기를 지원하지 않는 형식입니다. ('+t.l+')')+'<br>다운로드 후 확인하시기 바랍니다.</p><button class="btn" id="lvDl2">다운로드</button></div>'; $('lvDl2').onclick=$('lvDl').onclick; }
  if(!t.pv){ none(t.k==='hwp'?'한글(HWP) 파일은 미리보기를 지원하지 않습니다.':''); return; }
  call('getLibraryPreview',token,item.id,f.id).then(function(r){
    if(!$('lv')) return;
    if(!r.ok){ none(r.message); return; }
    if(r.kind==='image'){ var u=URL.createObjectURL(new Blob([b64Bytes(r.data)],{type:r.mime}));
      B.innerHTML='<img class="lv-img" src="'+u+'" alt="'+esc(f.name)+'">'; var im=B.firstChild; im.onclick=function(){ im.classList.toggle('full'); }; return; }
    if(r.kind==='text'){ var txt=new TextDecoder('utf-8').decode(b64Bytes(r.data)); B.innerHTML='<pre class="lv-txt"></pre>'; B.firstChild.textContent=txt; return; }
    if(r.kind!=='pdf'){ none(r.message); return; }
    loadPdfJs().then(function(lib){
      return lib.getDocument({data:b64Bytes(r.data),cMapUrl:'vendor/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'vendor/pdfjs/standard_fonts/'}).promise;
    }).then(function(doc){
      if(!$('lv')) return; pdfDoc=doc; $('lvZ').classList.remove('hidden');
      $('lvInfo').textContent=doc.numPages+'쪽'+(t.k!=='pdf'?' · PDF 변환':'');
      function draw(){
        B.innerHTML='<div class="lv-pages" id="lvP"></div>'; var P=$('lvP'), n=Math.min(doc.numPages,60), W=Math.min(B.clientWidth-16,1100)*zoom, dpr=Math.min(window.devicePixelRatio||1,2);
        var chain=Promise.resolve();
        for(var i=1;i<=n;i++)(function(i){ chain=chain.then(function(){ if(!$('lv')) return; return doc.getPage(i).then(function(pg){
          var v1=pg.getViewport({scale:1}), sc=W/v1.width, vp=pg.getViewport({scale:sc*dpr});
          var c=document.createElement('canvas'); c.width=vp.width; c.height=vp.height; c.style.width=Math.round(v1.width*sc)+'px'; c.style.height=Math.round(v1.height*sc)+'px';
          var box=document.createElement('div'); box.className='lv-pg'; box.appendChild(c); var lab=document.createElement('span'); lab.textContent=i+' / '+doc.numPages; box.appendChild(lab); P.appendChild(box);
          return pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise; }); }); })(i);
        if(doc.numPages>60) chain.then(function(){ var m=document.createElement('div'); m.className='lv-more'; m.textContent='60쪽까지 표시됩니다. 전체 내용은 다운로드하여 확인하시기 바랍니다.'; P.appendChild(m); });
      }
      draw();
      $('lvZi').onclick=function(){ if(zoom<3){ zoom=Math.min(3,zoom*1.5); draw(); } };
      $('lvZo').onclick=function(){ if(zoom>1){ zoom=Math.max(1,zoom/1.5); draw(); } };
    }).catch(function(){ none('미리보기를 열지 못했습니다.'); });
  }).catch(function(){ none('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주십시오.'); });
}
function libForm(){
  var max=D.config.libMaxMb||15;
  var mdl=modal('<h2>자료 등록</h2><label class="f" for="lC">분류</label><select class="inp" id="lC">'+D.config.libCategories.map(function(c){return '<option>'+esc(c)+'</option>';}).join('')+'</select>'+
    '<label class="f" for="lT">제목</label><input class="inp" id="lT" maxlength="100">'+
    '<label class="f" for="lB">설명 (선택)</label><textarea class="inp" id="lB" maxlength="5000"></textarea>'+
    '<label class="f" for="lF">파일 (최대 5개, 1개당 '+max+'MB)</label><input class="inp" id="lF" type="file" multiple style="padding-top:12px">'+
    '<label class="f" for="lL">링크 (선택)</label><input class="inp" id="lL" placeholder="https://">'+
    '<div class="err" id="lErr"></div><div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="lSend">등록</button></div>');
  $('lSend').onclick=function(){
    var fs=[].slice.call($('lF').files||[]).slice(0,5), t=$('lT').value.trim();
    if(!t){$('lErr').textContent='제목을 입력해 주십시오.';return;}
    var big=fs.filter(function(f){return f.size>max*1048576;})[0]; if(big){$('lErr').textContent=big.name+': '+max+'MB 이하 파일만 등록할 수 있습니다.';return;}
    var btn=this; btn.disabled=true; btn.textContent='등록 중…';
    Promise.all(fs.map(function(f){ return new Promise(function(res,rej){ var rd=new FileReader(); rd.onload=function(){ res({name:f.name,mime:f.type||'application/octet-stream',data:String(rd.result).split(',')[1]}); }; rd.onerror=rej; rd.readAsDataURL(f); }); }))
      .then(function(files){ return call('addLibrary',token,{category:$('lC').value,title:t,body:$('lB').value.trim(),link:$('lL').value.trim(),files:files}); })
      .then(function(r){ if(!r.ok){$('lErr').textContent=r.message;btn.disabled=false;btn.textContent='등록';return;} mdl.close(); libOpen=r.id; toast('등록되었습니다.'); reload('library'); })
      .catch(function(){ $('lErr').textContent='등록하지 못했습니다. 파일 크기를 확인해 주십시오.'; btn.disabled=false; btn.textContent='등록'; });
  };
}

/* =====================================================================
   칭찬 릴레이 — 익명 추천 · 이달의 시상대
   ===================================================================== */
var prMonth=null;
function renderPraise(){
  var P=D.praise, items=P.items; if(!prMonth) prMonth=P.month;
  var months=[P.month]; items.forEach(function(x){ if(months.indexOf(x.month)<0) months.push(x.month); }); months.sort().reverse();
  var mi=items.filter(function(x){return x.month===prMonth&&!x.hidden;});
  function rank(list){ var c={}; list.forEach(function(x){ var k=x.target+'|'+x.name; c[k]=c[k]||{name:x.name,n:0,cats:{}}; c[k].n++; c[k].cats[x.category]=(c[k].cats[x.category]||0)+1; });
    var arr=Object.keys(c).map(function(k){return c[k];}).sort(function(a,b){return b.n-a.n||(a.name<b.name?-1:1);});
    var r=0,prev=null; arr.forEach(function(x,i){ if(x.n!==prev){r=i+1;prev=x.n;} x.rank=r; }); return arr; }
  var R=rank(mi), Y=rank(items.filter(function(x){return x.month.slice(0,4)===prMonth.slice(0,4)&&!x.hidden;}));
  var mm=prMonth.split('-');
  var h='<div class="page-h"><h1>칭찬 릴레이</h1><p>월간 추천 상위 3명 시상</p></div>';
  h+='<div class="kpi-bar"><select id="pM">'+months.map(function(m){return '<option value="'+m+'"'+(m===prMonth?' selected':'')+'>'+m.replace('-','년 ')+'월</option>';}).join('')+'</select>'+
    '</div>';
  // 이달의 순위
  var top=R.filter(function(x){return x.rank<=3;});
  h+='<section class="card"><div class="hc-h"><b>'+(+mm[1])+'월 칭찬왕</b><span class="muted">추천 '+mi.length+'건</span></div>';
  if(!top.length) h+='<div class="empty">'+(+mm[1])+'월 추천 내역이 없습니다.</div>';
  else h+='<div class="rank3">'+[1,2,3].map(function(rk){ var ppl=R.filter(function(x){return x.rank===rk;}); if(!ppl.length) return '';
      return '<div class="rk r'+rk+'"><em>'+rk+'위</em>'+ppl.map(function(x){ var cat=Object.keys(x.cats).sort(function(a,b){return x.cats[b]-x.cats[a];})[0];
        return '<div class="rp"><b>'+esc(x.name)+'</b><small>'+esc(cat)+' · '+x.n+'표</small></div>'; }).join('')+'</div>'; }).join('')+'</div>';
  h+='</section>';
  if(can('writePraise')){
    var left=prMonth===P.month?Math.max(0,D.config.praisePerMonth-P.myCount):0;
    h+='<div class="card pcta"><div><b>동료 추천</b><div class="muted">이달 잔여 '+left+' / '+D.config.praisePerMonth+'회 · 동일인 월 1회 · 익명</div></div><button class="btn" id="pWrite"'+(left?'':' disabled')+'>추천하기</button></div>';
  }
  h+='<div class="sec-t">'+(+mm[1])+'월 추천 내용</div>';
  if(!mi.length&&!(can('users')&&items.some(function(x){return x.month===prMonth&&x.hidden;}))) h+='<div class="card empty">등록된 추천 내용이 없습니다.</div>';
  h+='<div class="pgrid">';
  items.filter(function(x){return x.month===prMonth&&(!x.hidden||can('users'));}).forEach(function(x){
    h+='<div class="pmsg'+(x.hidden?' hid':'')+'"><div class="pm-h"><b>'+esc(x.name)+'</b><span class="chip pc">'+esc(x.category)+'</span><span class="muted" style="margin-left:auto">'+esc(String(x.date).slice(5,10).replace('-','/'))+'</span></div>'+
      '<div class="esc-nl pm-t">'+esc(x.text)+'</div><div class="pm-f">'+
      (can('users')?'<button class="lnk" data-ph="'+esc(x.id)+'" data-hide="'+(x.hidden?'0':'1')+'">'+(x.hidden?'다시 보이기':'숨기기')+'</button>':'')+'</div></div>';
  });
  h+='</div>';
  if(Y.length){
    h+='<div class="sec-t">'+esc(mm[0])+'년 누적 순위</div><div class="card"><table class="kt yr"><thead><tr><th>순위</th><th>이름</th><th>추천</th><th>많이 받은 분야</th></tr></thead><tbody>'+
      Y.slice(0,10).map(function(x){ return '<tr><td>'+x.rank+'</td><th class="i">'+esc(x.name)+'</th><td><b>'+x.n+'</b></td><td>'+Object.keys(x.cats).sort(function(a,b){return x.cats[b]-x.cats[a];}).slice(0,2).map(esc).join(', ')+'</td></tr>'; }).join('')+'</tbody></table></div>';
  }
  $('main').innerHTML=h;
  $('pM').onchange=function(){ prMonth=this.value; renderPraise(); };
  if($('pWrite')) $('pWrite').onclick=praiseForm;
  document.querySelectorAll('[data-ph]').forEach(function(b){ b.onclick=function(){ call('hidePraise',token,b.dataset.ph,b.dataset.hide==='1').then(function(r){ if(!r.ok){toast(r.message);return;} reload('praise'); }); }; });
}
function praiseForm(){
  var P=D.praise, parts={};
  P.targets.forEach(function(t){ (parts[t.part]=parts[t.part]||[]).push(t); });
  var mdl=modal('<h2>동료 추천</h2><p class="muted" style="margin-top:4px;line-height:1.6">추천은 익명으로 처리됩니다.</p>'+
    '<label class="f" for="pT">추천할 동료</label><select class="inp" id="pT"><option value="">선택</option>'+Object.keys(parts).map(function(k){ return '<optgroup label="'+esc(k)+'">'+parts[k].map(function(t){ var done=P.myTargets.indexOf(t.id)>=0, me=t.name===D.user.name;
      return '<option value="'+esc(t.id)+'"'+(done||me?' disabled':'')+'>'+esc(t.name)+' '+esc(t.title)+(done?' (추천 완료)':me?' (본인)':'')+'</option>'; }).join('')+'</optgroup>'; }).join('')+'</select>'+
    '<label class="f">분야</label><div class="filters" id="pCs">'+D.config.praiseCategories.map(function(c,i){return '<button type="button" data-pc="'+esc(c)+'" class="'+(i===0?'on':'')+'">'+esc(c)+'</button>';}).join('')+'</div>'+
    '<label class="f" for="pX">추천 이유</label><textarea class="inp" id="pX" maxlength="500" placeholder="5자 이상 입력"></textarea>'+
    '<div class="err" id="pErr"></div><div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="pSend">추천하기</button></div>');
  var cat=D.config.praiseCategories[0];
  mdl.el.querySelectorAll('[data-pc]').forEach(function(b){ b.onclick=function(){ cat=b.dataset.pc; mdl.el.querySelectorAll('[data-pc]').forEach(function(x){x.classList.toggle('on',x===b);}); }; });
  $('pSend').onclick=function(){ var t=$('pT').value, x=$('pX').value.trim(); if(!t){$('pErr').textContent='추천할 동료를 선택해 주십시오.';return;} if(x.length<5){$('pErr').textContent='추천 이유를 5자 이상 입력해 주십시오.';return;}
    this.disabled=true; call('addPraise',token,{target:t,category:cat,text:x}).then(function(r){ if(!r.ok){$('pErr').textContent=r.message;$('pSend').disabled=false;return;} mdl.close(); prMonth=null; toast('추천이 등록되었습니다.'); reload('praise'); }); };
}

/* =====================================================================
   월간 KPI 리포트 (관리자 · 인쇄/PDF)
   ===================================================================== */
var repOpt={sum:true,plan:true,cats:[],detail:false};
/* 게시판 부착용 KPI 포스터 (A4 세로 1장) + 회의용 상세표(선택, A4 가로) */
function posterHtml(m){
  var I=D.info, yr=I['KPI연도']||'', s=monthSummary(m), ev=s.G+s.Y+s.R, pct=ev?Math.round(s.G/ev*100):0, C=2*Math.PI*40;
  var safe=safeDay(I['무재해기준일']);
  var ICO={G:'✓',Y:'△',R:'✕',N:'–',T:'·'};
  var h='<section class="rpage pz"><header class="pz-h"><div class="pz-logo"><img src="logo.svg" alt="'+esc(CO)+'"></div>'+
    '<div class="pz-tt"><span>'+esc(I['팀명']||'')+' · 월간 성과</span><h1>'+esc(yr)+'년 <b>'+(m+1)+'월</b> KPI</h1></div>'+
    '<div class="pz-sl">'+esc(I['한줄소개']||'')+'</div></header>';
  // 위쪽 3칸
  h+='<div class="pz-hero">';
  if(safe>0) h+='<div class="pz-box pz-safe"><span>무재해</span><b>'+safe.toLocaleString('ko-KR')+'<small>일째</small></b><em>'+esc(String(I['무재해기준일']).slice(0,10))+' 부터</em></div>';
  h+='<div class="pz-box pz-rate"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#EAEBEF" stroke-width="13"/>'+
    '<circle cx="50" cy="50" r="40" fill="none" stroke="#1A9C68" stroke-width="13" stroke-linecap="round" stroke-dasharray="'+(C*pct/100)+' '+C+'" transform="rotate(-90 50 50)"/>'+
    '<text x="50" y="57" text-anchor="middle">'+pct+'%</text></svg><div><span>이달 목표 달성률</span><b>'+ev+'개 중 '+s.G+'개 달성</b><em>목표가 있는 지표 기준</em></div></div>';
  h+='<div class="pz-box pz-cnt">'+gList().map(function(g){ return [g,GRADE[g][1]]; }).map(function(x){ return '<div class="c-'+x[0]+'"><b>'+s[x[0]]+'</b><span>'+ICO[x[0]]+' '+x[1]+'</span></div>'; }).join('')+'</div></div>';
  // 분야별 카드
  h+='<div class="pz-grid">';
  kpiCats().forEach(function(c){
    var lab=CAT[c]||[c[0],c], st=catStat(c,m);
    h+='<div class="pz-p p-'+st.st+'"><div class="pz-ph"><i>'+esc(lab[0])+'</i><div><b>'+esc(lab[1])+'</b><small>'+esc(catEn(c))+'</small></div><em>'+(st.t?st.g+' / '+st.t+' 달성':catNo(st))+'</em></div>';
    st.ks.forEach(function(k){
      var v=k.months[m], g=v==null?'N':(k.target==null?'T':gradeOf(k,v));
      h+='<div class="pz-k"><div class="pz-kn">'+esc(k.name)+'<small>'+(k.target==null?'추이 관리':'목표 '+fmtNum(k.target,k.unit)+esc(k.unit)+(k.target===0&&k.dir==='↓'?'':k.dir==='↓'?' 이하':' 이상'))+'</small></div>'+
        '<div class="pz-sp">'+sparkSvg(k,m)+'</div><div class="pz-kv k-'+g+'"><b>'+(v==null?'–':fmtNum(v,k.unit))+'</b><small>'+(v==null?'':esc(k.unit))+'</small></div><span class="pz-ic k-'+g+'">'+ICO[g]+'</span></div>';
    });
    h+='</div>';
  });
  // 칭찬왕 (있으면)
  var ym=yr+'-'+String(m+1).padStart(2,'0');
  if(D.praise&&D.praise.items){
    var c={}; D.praise.items.filter(function(x){ return x.month===ym&&!x.hidden; }).forEach(function(x){ var k=x.target+'|'+x.name; c[k]=c[k]||{name:x.name,n:0,cat:{}}; c[k].n++; c[k].cat[x.category]=(c[k].cat[x.category]||0)+1; });
    var top=Object.keys(c).map(function(k){return c[k];}).sort(function(a,b){return b.n-a.n;}).slice(0,3);
    h+='<div class="pz-p pz-pr"><div class="pz-ph"><i>★</i><div><b>'+(m+1)+'월 칭찬왕</b></div></div>';
    if(top.length) h+=top.map(function(x,i){ var cat=Object.keys(x.cat).sort(function(a,b){return x.cat[b]-x.cat[a];})[0];
      return '<div class="pz-prw"><span class="r'+(i+1)+'">'+(i+1)+'</span><b>'+esc(x.name)+'</b><em>'+esc(cat)+' · 추천 '+x.n+'건</em></div>'; }).join('');
    else h+='<div class="pz-prempty">이번 달 추천 없음</div>';
    h+='</div>';
  }
  h+='</div><footer class="pz-f"><span>'+(kTwo()?'<b class="k-G">✓ 달성</b> · <b class="k-R">✕ 미달</b>':'<b class="k-G">✓ 달성</b> 목표 100% 이상 · <b class="k-Y">△ 개선 필요</b> 85~99% · <b class="k-R">✕ 미달</b> 84% 이하')+' · 막대 = 1~12월 추이, 점선 = 목표</span>'+
    '<span>작성 '+ymd(new Date())+'</span></footer></section>';
  return h;
}
/* 미달 사유와 대책 페이지: 글 길이에 따라 A4 여러 장으로 나눔 */
function hasPlan(m){ return !!(D.notes&&(missOf(m).length||notesOf(m,'(주요 사항)').length)); }
function planPages(m){
  var I=D.info, yr=I['KPI연도']||'', B=[];
  notesOf(m,'(주요 사항)').forEach(function(n){ B.push('<div class="pl-m"><b>이달의 주요 사항</b><p class="esc-nl">'+esc(n.why)+'</p></div>'); });
  notesOf(m,'(원인과 대책)').forEach(function(n){ B.push('<div class="pl-m"><b>미달 지표 원인과 대책</b><p class="esc-nl">'+esc(n.plan)+'</p></div>'); });
  missOf(m).forEach(function(k){ var ps=notesOf(m,k.name), v=k.months[m];
    B.push('<div class="pl-k"><div class="pl-h"><b>'+esc(k.name)+'</b><span><strong>'+fmtNum(v,k.unit)+esc(k.unit)+'</strong> / '+esc(tgtTxt(k))+'</span><em>✕ 미달</em></div>'+(ps.length?ps.map(planHtml).join(''):'<div class="plan none">사유와 대책 미작성</div>')+'</div>'); });
  // 실제 높이를 재서 A4 한 장에 들어가는 만큼씩 나눔
  var t=document.createElement('div'), mm=96/25.4; t.className='rpage pz pl'; t.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden;height:auto;display:block'; t.innerHTML=B.join(''); document.body.appendChild(t);
  var H=[].map.call(t.children,function(e){ return e.offsetHeight/mm+3; }); document.body.removeChild(t);
  var P=[[]], h=0; B.forEach(function(b,i){ if(h+H[i]>238&&P[P.length-1].length){ P.push([]); h=0; } P[P.length-1].push(b); h+=H[i]; });
  return P.map(function(x,i){ return '<section class="rpage pz pl"><header class="pz-h pzc-h"><div class="pz-logo"><img src="logo.svg" alt="'+esc(CO)+'"></div><div class="pz-tt"><span>'+esc(I['팀명']||'')+' · '+esc(yr)+'년 '+(m+1)+'월 KPI</span><h1>미달 사유와 대책</h1></div></header>'+
    '<div class="pl-l">'+x.join('')+'</div><footer class="pz-f"><span>'+(P.length>1?(i+1)+' / '+P.length:'')+'</span><span>작성 '+ymd(new Date())+'</span></footer></section>'; });
}
/* 분야별 그래프 페이지: 지표마다 1~12월 막대그래프 (값·목표선 표시) */
function pzChart(k,m,hmm){
  var W=1000, H=Math.round(hmm/0.19), pt=34, pb=34, pl=8, pr=118, ih=H-pt-pb, bw=(W-pl-pr)/12;
  var vals=k.months.filter(function(x){return x!=null;}), all=vals.concat(k.target!=null?[k.target]:[]);
  var mx=Math.max.apply(null,all.concat([0])), mn=Math.min.apply(null,all.length?all:[0]), lo=0;
  if(mx>0&&mn>0&&mn/mx>0.7) lo=Math.max(0,Math.floor((mn-(mx-mn)*0.6-mx*0.03)/5)*5);   // 99%대 지표는 아래를 잘라서 차이가 보이게
  var top=lo+((mx-lo)||1)*1.22;
  var y=function(v){ return pt+ih-((Math.max(v,lo)-lo)/(top-lo))*ih; };
  var g='<svg viewBox="0 0 '+W+' '+H+'" class="pzc-svg">';
  g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+(pt+ih)+'" y2="'+(pt+ih)+'" stroke="#CED1D7" stroke-width="2"/>';
  k.months.forEach(function(v,i){
    var cx=pl+bw*(i+0.5), w=bw*0.56, cur=i===m;
    if(cur) g+='<rect x="'+(cx-bw/2+3)+'" y="4" width="'+(bw-6)+'" height="'+(H-8)+'" rx="10" fill="#F1F2F5"/>';
    if(v!=null){
      var st=k.target==null?'T':gradeOf(k,v), yy=y(v), hh=Math.max(pt+ih-yy,4);
      g+='<rect x="'+(cx-w/2)+'" y="'+(pt+ih-hh)+'" width="'+w+'" height="'+hh+'" rx="5" fill="'+GCOL[st]+'"'+(cur?'':' fill-opacity=".8"')+'/>';
      g+='<text x="'+cx+'" y="'+(pt+ih-hh-9)+'" text-anchor="middle" class="v'+(cur?' cur':'')+'">'+fmtNum(v,k.unit)+'</text>';
    } else g+='<text x="'+cx+'" y="'+(pt+ih-8)+'" text-anchor="middle" class="na">–</text>';
    g+='<text x="'+cx+'" y="'+(H-9)+'" text-anchor="middle" class="m'+(cur?' cur':'')+'">'+(i+1)+'월</text>';
  });
  if(k.target!=null){ var ty=y(k.target);
    g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+ty+'" y2="'+ty+'" stroke="#1B1F28" stroke-width="2.5" stroke-dasharray="10 7"/>';
    g+='<rect x="'+(W-pr+8)+'" y="'+(ty-15)+'" width="'+(pr-10)+'" height="30" rx="15" fill="#1B1F28"/><text x="'+(W-pr/2+3)+'" y="'+(ty+6)+'" text-anchor="middle" class="t">목표 '+esc(fmtNum(k.target,k.unit)+k.unit)+'</text>'; }
  if(lo>0) g+='<path d="M'+(pl)+' '+(pt+ih-10)+' l10 -6 l10 6 l10 -6" fill="none" stroke="#BABDC5" stroke-width="2"/>';   // 아래를 잘랐다는 표시
  return g+'</svg>';
}
function catPageHtml(c,m){
  var I=D.info, yr=I['KPI연도']||'', lab=CAT[c]||[c[0],c], st=catStat(c,m), n=st.ks.length;
  var hmm=Math.max(17,Math.min(78,(232-n*27)/n));
  var h='<section class="rpage pz pzc"><header class="pz-h pzc-h"><div class="pz-logo"><img src="logo.svg" alt="'+esc(CO)+'"></div>'+
    '<div class="pz-tt"><span>'+esc(I['팀명']||'')+' · '+esc(yr)+'년 '+(m+1)+'월 KPI · 분야별 추이</span><h1><i class="pzc-i p-'+st.st+'">'+esc(lab[0])+'</i>'+esc(lab[1])+' <small>'+esc(catEn(c))+'</small></h1></div>'+
    '<div class="pzc-st p-'+st.st+'">'+(st.t?'<b>'+st.g+' / '+st.t+'</b><span>이달 달성</span>':catNo(st)==='미입력'?'<b>–</b><span>미입력</span>':'<b>추이</b><span>관리 지표</span>')+'</div></header><div class="pzc-list">';
  st.ks.forEach(function(k){
    var v=k.months[m], g=v==null?'N':(k.target==null?'T':gradeOf(k,v));
    var done=k.months.filter(function(x){return x!=null;}), Y=ytd(k);
    var ok=k.target==null?null:k.months.filter(function(x){return x!=null&&gradeOf(k,x)==='G';}).length;
    h+='<div class="pzc-k"><div class="pzc-kh"><div><b>'+esc(k.name)+'</b><small>'+esc(tgtTxt(k))+(k.desc?' · '+esc(k.desc):'')+'</small></div>'+
      '<div class="pzc-now k-'+g+'"><span>'+(m+1)+'월</span><b>'+(v==null?'–':fmtNum(v,k.unit))+'<small>'+(v==null?'':esc(k.unit))+'</small></b><em class="pz-ic k-'+g+'">'+({G:'✓',Y:'△',R:'✕',N:'–',T:'·'})[g]+'</em></div></div>'+
      pzChart(k,m,hmm)+
      '<div class="pzc-ft"><span>올해 '+(Y?Y.lab:'누계')+' <b>'+(Y?fmtNum(Y.v,k.unit)+esc(k.unit):'–')+'</b></span>'+
      (ok!=null&&done.length?'<span>달성 <b>'+ok+' / '+done.length+'개월</b></span>':'')+'<span>입력 '+done.length+'개월</span></div></div>';
  });
  h+='</div><footer class="pz-f"><span><b class="k-G">■ 달성</b> · '+(kTwo()?'':'<b class="k-Y">■ 개선 필요</b> · ')+'<b class="k-R">■ 미달</b> · <b style="color:#1B1F28">■ 추이 관리</b> · 점선 = 목표 · 파란 칸 = 이번 달</span>'+
    '<span>작성 '+ymd(new Date())+'</span></footer></section>';
  return h;
}
/* 올해 값 요약: 비율·습숙도는 평균, 인원(명)은 최근 값, 나머지는 누계 */
function ytd(k){ var d=k.months.filter(function(x){return x!=null;}); if(!d.length) return null;
  if(k.unit==='%'||/율|습숙|도$/.test(k.name)) return {lab:'평균',v:d.reduce(function(a,b){return a+b;},0)/d.length};
  if(k.unit==='명') return {lab:'최근',v:d[d.length-1]};
  return {lab:'누계',v:d.reduce(function(a,b){return a+b;},0)}; }
function renderReport(){
  if(kpiMonth==null) kpiMonth=latestMonth();
  var m=kpiMonth, yr=D.info['KPI연도']||'', cats=kpiCats();
  var h='<div class="noprint rep-bar"><a href="#kpi" class="back">‹ KPI로</a><select id="rM">'+[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){return '<option value="'+i+'"'+(i===m?' selected':'')+'>'+(i+1)+'월</option>';}).join('')+'</select>'+
    '<button class="btn" id="rPrint">인쇄 / PDF 저장</button></div>'+
    '<div class="noprint rep-opts"><b>출력 항목</b>'+
      '<label><input type="checkbox" data-ro="sum"'+(repOpt.sum?' checked':'')+'> 전체 요약 (1장)</label>'+
      (hasPlan(m)?'<label><input type="checkbox" data-ro="plan"'+(repOpt.plan?' checked':'')+'> 미달 사유와 대책</label>':'')+
      cats.map(function(c){ var l=CAT[c]||[c,c]; return '<label><input type="checkbox" data-rc="'+esc(c)+'"'+(repOpt.cats.indexOf(c)>=0?' checked':'')+'> '+esc(l[1])+' 그래프</label>'; }).join('')+
      '<button class="btn sm ghost" id="rAll" type="button">분야 전체</button>'+
      '<label><input type="checkbox" id="rD"'+(repOpt.detail?' checked':'')+'> 상세 실적표 (가로)</label>'+
      '<span class="muted">용지 A4 · 인쇄 창에서 PDF 저장 가능</span></div>';
  h+='<div class="rep">';
  if(repOpt.sum) h+='<div class="pz-wrap">'+posterHtml(m)+'</div>';
  var plan=repOpt.plan&&hasPlan(m); if(plan) h+=planPages(m).map(function(x){ return '<div class="pz-wrap">'+x+'</div>'; }).join('');
  cats.forEach(function(c){ if(repOpt.cats.indexOf(c)>=0) h+='<div class="pz-wrap">'+catPageHtml(c,m)+'</div>'; });
  if(!repOpt.sum&&!plan&&!repOpt.cats.length&&!repOpt.detail) h+='<div class="card empty noprint">출력 항목을 1개 이상 선택해 주십시오.</div>';
  if(repOpt.detail){
    h+='<section class="rpage rdetail"><div class="rh"><div><div class="rco">'+esc(D.info['회사명']||'')+'</div><h1>'+esc(D.info['팀명']||'')+' '+esc(yr)+'년 '+(m+1)+'월 KPI 상세표</h1></div><div class="rdate">작성일 '+ymd(new Date())+'</div></div>';
    h+='<table class="kt rtab"><thead><tr><th>분야</th><th class="c1">지표</th><th>단위</th><th>월 목표</th>'+[1,2,3,4,5,6,7,8,9,10,11,12].map(function(i){return '<th'+(i-1===m?' class="sel"':'')+'>'+i+'월</th>';}).join('')+'<th>누계·평균</th><th>판정</th></tr></thead><tbody>';
    cats.forEach(function(c){ var ks=D.kpi.filter(function(k){return k.cat===c;});
      ks.forEach(function(k,i){ var Y=ytd(k);
        var g=gradeOf(k,k.months[m]);
        h+='<tr>'+(i===0?'<th class="g" rowspan="'+ks.length+'">'+esc((CAT[c]||[c,c])[1])+'</th>':'')+'<th class="i">'+esc(k.name)+'</th><td>'+esc(k.unit)+'</td><td>'+(k.target==null?'-':fmtNum(k.target,k.unit)+(k.dir==='↓'?' ↓':' ↑'))+'</td>'+
          k.months.map(function(x,j){ var gg=gradeOf(k,x); return '<td class="'+(j===m?'sel ':'')+(x!=null&&k.target!=null?'g'+gg:'')+'">'+(x==null?'':fmtNum(x,k.unit))+'</td>'; }).join('')+
          '<td><b>'+(Y?fmtNum(Y.v,k.unit):'')+'</b></td><td>'+(k.months[m]==null?'':(k.target==null?'<span class="chip st-N">추이</span>':'<span class="chip st-'+g+'">'+GRADE[g][0]+' '+GRADE[g][1]+'</span>'))+'</td></tr>'; });
    });
    h+='</tbody></table><div class="muted" style="margin-top:6px">'+(kTwo()?'목표를 충족하면 달성, 충족하지 못하면 미달':'100% 이상 달성 · 85~99% 개선 필요 · 84% 이하 미달')+'</div></section>';
  }
  h+='</div>';
  $('main').innerHTML=h;
  $('rM').onchange=function(){ kpiMonth=+this.value; renderReport(); };
  $('rD').onchange=function(){ repOpt.detail=this.checked; renderReport(); };
  document.querySelectorAll('[data-ro]').forEach(function(x){ x.onchange=function(){ repOpt[x.dataset.ro]=this.checked; renderReport(); }; });
  document.querySelectorAll('[data-rc]').forEach(function(x){ x.onchange=function(){ var c=this.dataset.rc, i=repOpt.cats.indexOf(c); if(this.checked&&i<0) repOpt.cats.push(c); if(!this.checked&&i>=0) repOpt.cats.splice(i,1); renderReport(); }; });
  $('rAll').onclick=function(){ repOpt.cats=repOpt.cats.length===cats.length?[]:cats.slice(); renderReport(); };
  $('rPrint').onclick=function(){ window.print(); };
  fitPoster();
}
/* 화면에서는 포스터를 화면 폭에 맞게 줄여서 보여줌 (인쇄는 원래 크기) */
function fitPoster(){ document.querySelectorAll('.pz-wrap').forEach(function(w){ var pz=w.firstChild; pz.style.zoom=''; var r=Math.min(1,(w.clientWidth)/pz.offsetWidth); if(r<1) pz.style.zoom=r; }); }
window.addEventListener('resize',function(){ if(route==='report') fitPoster(); });
window.addEventListener('beforeprint',function(){ document.querySelectorAll('.pz').forEach(function(pz){ pz.style.zoom=''; }); });
window.addEventListener('afterprint',function(){ if(route==='report') fitPoster(); });


/* =====================================================================
   사진 전달함 — 휴대폰 사진을 PC로, 팀원에게 (카톡 없이)
   ===================================================================== */
var X=null, xSel=[], xTo='ME', xPick=[], xMemo='', xQ='norm', xView='all', xTimer=null, xBusy=false, xBlobs={};
function fmtTs(ts){ var d=new Date(ts), t=new Date(), same=d.toDateString()===t.toDateString();
  return (same?'오늘 ':(d.getMonth()+1)+'/'+d.getDate()+' ')+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function isImg(n,mime){ return /^image\//.test(mime||'')||/\.(jpe?g|png|gif|webp|bmp|heic)$/i.test(n||''); }
var xOpen=false;
function xKey(){ return 'xseen_'+(D&&D.user?D.user.name:''); }
function xMine(){ try{ return JSON.parse((store()&&store().getItem('xmine'))||'[]'); }catch(e){ return []; } }
function xRememberBatch(b){ var a=xMine(); a.push(b); a=a.slice(-200); try{ store().setItem('xmine',JSON.stringify(a)); }catch(e){} }
/* 새로 받은 사진 수 (이 기기에서 보낸 것은 제외) → 아이콘 숫자 */
function xNewItems(){ var seen=Number((store()&&store().getItem(xKey()))||0), mine=xMine(), sr=xcSeen(); X.items.forEach(function(x){ if(x.mine&&x.to!=='ME') xcOf(x).forEach(function(k){ if(x.ts>(sr[k]||0)) sr[k]=x.ts; }); });   // 내가 답한 방은 그 앞까지 읽은 것
  return X.items.filter(function(x){ return x.ts>seen&&mine.indexOf(x.batch)<0&&!(x.mine&&x.to!=='ME')&&x.ts>(sr[xcOf(x)[0]]||0); }); }
function xUnread(){ return xNewItems().length; }
function xUpdateBadge(){
  var el=$('xBadge'); if(!el||!X) return;
  var n=xUnread();
  [el,$('xcFab')&&$('xcFab').querySelector('em')].forEach(function(e){ if(e){ e.textContent=n>99?'99+':n; e.classList.toggle('hidden',!n||xOpen); } });
  document.title=(n&&(xcPC()||CHATW)?'('+(n>99?'99+':n)+') ':'')+document.title.replace(/^\(\d+\+?\) /,'');
}
function xMarkSeen(){ if(!X) return; var mx=X.items.reduce(function(a,x){return Math.max(a,x.ts);},0); try{ store().setItem(xKey(),String(Math.max(mx,Number(store().getItem(xKey())||0)))); }catch(e){} xUpdateBadge(); }
/* 새 글 확인 간격: 대화창이 열려 있으면 5초(10분 동안 조용하면 15초), PC 30초, 휴대폰 1분. 다른 탭을 보는 동안은 PC만 1분 */
var xLast=0, xIng=false;
function xGap(){ var pc=xcPC(); return document.visibilityState!=='visible'?(pc||CHATW?60000:Infinity):xOpen?15000:xc&&xc.open?(Date.now()-xc.act>600000?15000:5000):pc?30000:60000; }
function xBoot(){
  clearInterval(xTimer); if(!can('transfer')){ xcOff(); if(CHATW&&!$('xcNo')) document.body.insertAdjacentHTML('beforeend','<p id="xcNo" class="card empty" style="margin:20px">대화창 사용으로 지정된 관리자만 이용할 수 있습니다.</p>'); return; }
  xcBoot(); loadX(false);
  xTimer=setInterval(function(){ xcBack(); if(!D||!can('transfer')){ clearInterval(xTimer); return; } if(!xBusy&&!xIng&&Date.now()-xLast>=xGap()) loadX(false).then(function(){ if(xOpen) xMarkSeen(); }); },1000);
  if(sharedPending){ sharedPending=false; if(!xc.open) xcOpen(true); xc.pick=false; xc.ls=false; xc.room='ME'; xcSave(); xcDraw(true); loadShared(); }
}
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible'&&D&&can('transfer')&&!xBusy) loadX(false); });
function openXPanel(){
  if(!can('transfer')){ toast('대화창 사용으로 지정된 관리자만 이용할 수 있습니다.'); return; }
  if($('xPanel')) return;
  xOpen=true;
  var w=document.createElement('div'); w.id='xPanel'; w.className='xpanel-bg';
  w.innerHTML='<aside class="xpanel" role="dialog" aria-modal="true" aria-label="사진 전달"><header class="xp-h"><div><b>'+ICON.transfer+'사진 전달</b><span>보관 기간 '+(X?X.keepDays:7)+'일</span></div><button class="xp-x" id="xClose" aria-label="닫기">×</button></header>'+
    '<div class="xp-b"><section class="xsend" id="xSend"></section><div class="xlist-h"><div class="seg sm" id="xTabs"></div><button class="btn sm ghost" id="xRef" title="새로고침">↻</button></div><div id="xList"><div class="empty">불러오는 중…</div></div></div></aside>';
  document.body.appendChild(w); document.body.classList.add('noscroll');
  requestAnimationFrame(function(){ w.classList.add('on'); });
  w.addEventListener('click',function(e){ if(e.target===w) closeXPanel(); });
  $('xClose').onclick=closeXPanel;
  $('xRef').onclick=function(){ loadX(true); };
  drawXSend(); drawXList(); loadX(true).then(xMarkSeen);
}
function closeXPanel(){
  var w=$('xPanel'); if(!w) return;
  if(xBusy&&!confirm('전송 중입니다. 창을 닫아도 전송은 계속됩니다. 닫으시겠습니까?')) return;
  xOpen=false; xPk=null; w.classList.remove('on'); document.body.classList.remove('noscroll');
  setTimeout(function(){ w.remove(); },220);
  xMarkSeen(); xcDraw();
}
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&xOpen&&!document.querySelector('.modal')) closeXPanel(); });
function loadX(showErr){
  var tk=token; xLast=Date.now(); xIng=true;
  return call('getTransfers',tk,X&&X.ver||'').then(function(r){
    xIng=false; if(token!==tk) return;
    if(!r.ok){ if(showErr) toast(r.message); return; }
    if(r.same){ if(xOpen&&showErr) drawXList(); xcDraw(); return; }
    var before=X?X.items.map(function(i){return i.id;}).join():'';
    if(xc&&before!==r.items.map(function(i){return i.id;}).join()) xc.act=Date.now();
    X=r; if(xc&&xc.pick){ xc.pick=false; if(!xc.files.length&&!$('xcT').value){ xcPick0(); xcSave(); } } xUpdateBadge(); xcDraw();
    if(xOpen){ if(!$('xPeople')&&xTo==='PICK') drawXSend(); if(X.items.map(function(i){return i.id;}).join()!==before||showErr) drawXList(); }
  }).catch(function(){ xIng=false; if(showErr) toast('불러오지 못했습니다.'); });
}
function drawXSend(){
  var el=$('xSend'); if(!el) return;
  var mob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  var h='<div class="xs-h"><b>보내기</b><span class="muted">보낸 사람과 받는 사람만 열람</span></div>';
  h+='<div class="xpick'+(mob?'':' pc')+'">'+
    (mob?'<label class="xbtn main"><input type="file" id="xCam" accept="image/*" capture="environment" hidden>'+ICON.transfer+'<span>사진 촬영</span></label>':'')+
    '<label class="xbtn main"><input type="file" id="xGal" accept="image/*" multiple hidden>'+ICON.image+'<span>'+(mob?'앨범에서 선택':'사진 선택')+'</span></label>'+
    '<label class="xbtn"><input type="file" id="xFile" multiple hidden>'+ICON.clip+'<span>파일</span></label></div>';
  h+='<label class="xl xm-l" for="xMemo">글</label><textarea class="inp xmemo" id="xMemo" maxlength="1000" rows="3" placeholder="사진과 함께 보낼 내용 (글만 보내기도 가능)">'+esc(xMemo)+'</textarea>';
  if(!mob) h+='<div class="xdrop" id="xDrop">파일을 끌어다 놓거나 <b>Ctrl+V</b>로 붙여넣기</div>';
  if(xSel.length) h+='<div class="xsel">'+xSel.map(function(f,i){ return '<div class="xs-it">'+(f.url?'<img src="'+f.url+'" alt="">':'<div class="xs-doc">'+ICON.doc+'<small>'+esc(f.file.name)+'</small></div>')+(f.url?'<button type="button" class="tn" data-xtn="'+i+'">'+ICON.turn+'돌리기</button>':'')+'<button data-xrm="'+i+'" aria-label="빼기">×</button></div>'; }).join('')+'</div>';
    h+='<div id="xMore"'+(xSel.length||xMemo.trim()?'':' class="hidden"')+'><div class="xto"><span class="xl">받는 사람</span><div class="seg sm">'+[['ME','나에게'],['PICK','인원 선택'],['ALL','전체']].map(function(o){ return '<button data-xto="'+o[0]+'" class="'+(xTo===o[0]?'on':'')+'">'+o[1]+'</button>'; }).join('')+'</div></div>';
    if(xTo==='PICK'){
      var ppl=(X&&X.people)||[];
      h+='<div class="xpeople" id="xPeople">'+(ppl.length?ppl.map(function(p){ return '<label class="xpp'+(xPick.indexOf(p.sabun)>=0?' on':'')+'"><input type="checkbox" value="'+esc(p.sabun)+'"'+(xPick.indexOf(p.sabun)>=0?' checked':'')+'>'+esc(p.name)+(p.dept?'<small>'+esc(p.dept)+'</small>':'')+'</label>'; }).join(''):'<span class="muted">등록된 팀원이 없습니다.</span>')+'</div>';
    }
    if(xSel.length) h+='<div class="xq"><label><input type="radio" name="xq" value="norm"'+(xQ==='norm'?' checked':'')+'> 일반 화질</label><label><input type="radio" name="xq" value="orig"'+(xQ==='orig'?' checked':'')+'> 원본 화질</label></div>';
    h+='<div class="xprog hidden" id="xProg"><div><i id="xBar"></i></div><span id="xPt"></span></div>';
    h+='<button class="btn full" id="xGo">'+(xSel.length?xSel.length+'개 보내기':'글 보내기')+'</button></div>';
  el.innerHTML=h;
  ['xCam','xGal','xFile'].forEach(function(id){ if($(id)) $(id).onchange=function(){ addXFiles(this.files); this.value=''; }; });
  if($('xDrop')){ var dz=$('xDrop');
    dz.ondragover=function(e){ e.preventDefault(); dz.classList.add('on'); }; dz.ondragleave=function(){ dz.classList.remove('on'); };
    dz.ondrop=function(e){ e.preventDefault(); dz.classList.remove('on'); addXFiles(e.dataTransfer.files); }; }
  el.querySelectorAll('[data-xtn]').forEach(function(b){ b.onclick=function(){ if(!xBusy) turnSel(xSel[+b.dataset.xtn],function(){ if(!xBusy) drawXSend(); }); }; });
  el.querySelectorAll('[data-xrm]').forEach(function(b){ b.onclick=function(){ var f=xSel.splice(+b.dataset.xrm,1)[0]; if(f&&f.url) URL.revokeObjectURL(f.url); drawXSend(); }; });
  el.querySelectorAll('[data-xto]').forEach(function(b){ b.onclick=function(){ xMemo=$('xMemo').value; xTo=b.dataset.xto; drawXSend(); }; });
  el.querySelectorAll('.xpp input').forEach(function(c){ c.onchange=function(){ var v=c.value, i=xPick.indexOf(v); if(c.checked&&i<0) xPick.push(v); if(!c.checked&&i>=0) xPick.splice(i,1); c.parentNode.classList.toggle('on',c.checked); }; });
  el.querySelectorAll('[name=xq]').forEach(function(r){ r.onchange=function(){ xQ=r.value; }; });
  var grow=function(){ var t=$('xMemo'); t.style.height='auto'; t.style.height=Math.min(260,Math.max(84,t.scrollHeight+2))+'px'; };
  $('xMemo').oninput=function(){ xMemo=this.value; $('xMore').classList.toggle('hidden',!xSel.length&&!xMemo.trim()); grow(); }; if(xMemo) grow();
  if($('xGo')) $('xGo').onclick=sendX;
}
document.addEventListener('paste',function(e){
  if(!e.clipboardData) return; var inC=xc&&xc.open&&!xOpen&&$('xc')&&($('xc').contains(e.target)||e.target===document.body)&&!document.querySelector('.modal'); if(!xOpen&&!inC) return;
  var fs=[].slice.call(e.clipboardData.files||[]); if(!fs.length||(/^(xMemo|xcT)$/.test(e.target.id)&&e.clipboardData.getData('text/plain'))) return;   // 글 칸에 엑셀 칸을 붙이면 글자만
  e.preventDefault(); (inC?xcAdd:addXFiles)(fs.map(function(f,i){ return f.name&&f.name!=='image.png'?f:new File([f],'붙여넣기_'+Date.now()+'_'+i+'.png',{type:f.type}); }));
});
function addXFiles(list){
  var max=((X&&X.maxMb)||20)*1048576, big=[];
  [].slice.call(list||[]).forEach(function(f){
    if(xSel.length>=50) return;
    if(f.size>max&&!(isImg(f.name,f.type)&&xQ==='norm')){ big.push(f.name); return; }
    xSel.push({file:f,url:isImg(f.name,f.type)&&!/heic/i.test(f.type+f.name)?URL.createObjectURL(f):''});
  });
  if(big.length) toast(big.length+'개는 용량('+(X?X.maxMb:20)+'MB)을 초과하여 제외되었습니다.');
  drawXSend();
}
/* 사진 줄이기(보통 화질)와 미리보기 만들기 */
function loadImg(f){ return new Promise(function(res,rej){ var u=URL.createObjectURL(f), im=new Image(); im.onload=function(){ res({im:im,u:u}); }; im.onerror=function(){ URL.revokeObjectURL(u); rej(); }; im.src=u; }); }
function drawTo(im,maxSide,q){ var s=Math.min(1,maxSide/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(im.naturalWidth*s)); c.height=Math.max(1,Math.round(im.naturalHeight*s));
  var g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height);
  return {c:c,q:q}; }
/* 사진 돌리기: r 은 오른쪽으로 90도씩 몇 번인지 */
function turnImg(im,r,maxSide,q){ var o=drawTo(im,maxSide,q); r=((r||0)%4+4)%4; if(!r) return o; var s=o.c, c=document.createElement('canvas'), w=s.width, h=s.height;
  c.width=r%2?h:w; c.height=r%2?w:h; var g=c.getContext('2d'); g.translate(c.width/2,c.height/2); g.rotate(r*Math.PI/2); g.drawImage(s,-w/2,-h/2); return {c:c,q:q}; }
function turnBlob(b,r){ return loadImg(b).then(function(L){ return canvasBlob(turnImg(L.im,r,4096,0.93)).then(function(o){ URL.revokeObjectURL(L.u); if(!o) throw new Error('사진을 돌리지 못했습니다.'); return o; }); }); }
/* 보내기 전에 고른 사진 돌리기. 늘 처음 사진에서 돌려 화질이 줄지 않음 */
function turnSel(f,draw){ f.org=f.org||f.file; f.rot=((f.rot||0)+1)%4; var r=f.rot;
  f.turn=(r?turnBlob(f.org,r).then(function(b){ return new File([b],f.org.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}); }):Promise.resolve(f.org)).then(function(n){ if(f.rot!==r) return; var u=f.url; f.file=n; f.url=URL.createObjectURL(n); f.turn=null; draw(); URL.revokeObjectURL(u); },function(){ if(f.rot!==r) return; f.turn=null; f.file=f.org; f.rot=0; toast('사진을 돌리지 못했습니다.'); }); }
function turning(l){ return Promise.all(l.map(function(f){ return f.turn; })); }
function canvasBlob(o){ return new Promise(function(res){ o.c.toBlob(function(b){ res(b); },'image/jpeg',o.q); }); }
function blobB64(b){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res(String(r.result).split(',')[1]); }; r.onerror=rej; r.readAsDataURL(b); }); }
function prepX(f,q){ q=q||xQ;
  if(!isImg(f.name,f.type)) return blobB64(f).then(function(d){ return {name:f.name,mime:f.type||'application/octet-stream',data:d,thumb:''}; });
  return loadImg(f).then(function(L){
    var thumb=drawTo(L.im,320,0.6).c.toDataURL('image/jpeg',0.6);
    var shrink=q==='norm'&&(f.size>1200000||Math.max(L.im.naturalWidth,L.im.naturalHeight)>2560||!/jpe?g|png/i.test(f.type));
    var p=shrink?canvasBlob(drawTo(L.im,2560,0.85)):Promise.resolve(f);
    return p.then(function(b){ URL.revokeObjectURL(L.u); return blobB64(b).then(function(d){
      return {name:shrink?f.name.replace(/\.[^.]+$/,'')+'.jpg':f.name,mime:shrink?'image/jpeg':(f.type||'image/jpeg'),data:d,thumb:thumb.length<45000?thumb:''}; }); });
  }).catch(function(){ return blobB64(f).then(function(d){ return {name:f.name,mime:f.type||'application/octet-stream',data:d,thumb:''}; }); });
}
function sendX(){
  if(xBusy||(!xSel.length&&!xMemo.trim())) return;
  if(xSel.some(function(f){ return f.turn; })){ turning(xSel).then(sendX); return; }
  if(xTo==='PICK'&&!xPick.length){ toast('받는 사람을 선택해 주십시오.'); return; }
  var to=xTo==='PICK'?xPick.join(','):xTo, memo=xMemo.trim(), batch=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  var list=xSel.slice(), done=0, fail=[]; xBusy=true; xRememberBatch(batch);
  $('xGo').disabled=true; $('xMemo').disabled=true;
  if(!list.length){ $('xGo').textContent='보내는 중…';
    call('addTransfer',token,{text:true,batch:batch,to:to,memo:memo}).then(function(r){ if(!r.ok){ toast(r.message); return; } xMemo=''; toast('글을 보냈습니다.'); },function(){ toast('보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.'); }).then(function(){ xBusy=false; drawXSend(); loadX(true); });
    return; }
  $('xProg').classList.remove('hidden');
  function step(){ $('xBar').style.width=Math.round(done/list.length*100)+'%'; $('xPt').textContent=done+' / '+list.length+' 등록 중…'; }
  step();
  var chain=Promise.resolve();
  list.forEach(function(it){ chain=chain.then(function(){ return prepX(it.file).then(function(d){ d.batch=batch; d.to=to; d.memo=memo; return call('addTransfer',token,d); })
    .then(function(r){ if(!r.ok) fail.push(it.file.name+': '+r.message); else { if(it.url) URL.revokeObjectURL(it.url); xSel.splice(xSel.indexOf(it),1); } })
    .catch(function(){ fail.push(it.file.name+': 올리지 못함'); }).then(function(){ done++; step(); }); }); });
  chain.then(function(){ xBusy=false; xMemo=fail.length?memo:'';
    if(fail.length) alert('일부를 보내지 못했습니다.\n'+fail.join('\n')); else toast(list.length+'개를 보냈습니다.');
    drawXSend(); loadX(true); });
}
function drawXList(){
  var el=$('xList'); if(!el) return;
  if($('xTabs')){ $('xTabs').innerHTML=[['all','전체'],['in','받은 사진'],['out','보낸 사진']].map(function(o){ return '<button data-xv="'+o[0]+'" class="'+(xView===o[0]?'on':'')+'">'+o[1]+'</button>'; }).join('');
    $('xTabs').querySelectorAll('[data-xv]').forEach(function(b){ b.onclick=function(){ xView=b.dataset.xv; xPk=null; drawXList(); }; }); }
  if(!X){ return; }
  var pic=function(x){ return !!x.name; }, cnt=function(L){ var n=L.filter(pic).length; return n?n+'개':'글'; }, items=X.items.filter(function(x){ return xView==='all'||(xView==='out'?x.mine&&x.to!=='ME':(!x.mine||x.to==='ME')); });
  if(!items.length){ el.innerHTML='<div class="card empty">'+(xView==='out'?'보낸 사진이 없습니다.':'받은 사진이 없습니다.')+'</div>'; return; }
  var may=items.filter(function(x){ return x.mine||can('users'); }), ids=items.map(function(x){ return x.id; }); if(xPk) xPk=xPk.filter(function(i){ return ids.indexOf(i)>=0; });
  var groups=[], gi={};
  items.forEach(function(x){ var k=x.batch||x.id; if(gi[k]==null){ gi[k]=groups.length; groups.push({k:k,items:[]}); } groups[gi[k]].items.push(x); });
  el.innerHTML=(may.length?'<div class="xbar'+(xPk?' on':'')+'">'+(xPk?'<b>'+xPk.length+'개 선택</b><button class="btn sm ghost" id="xPa">'+(xPk.length===may.length?'선택 해제':'모두 선택')+'</button><button class="btn sm danger" id="xPd"'+(xPk.length?'':' disabled')+'>삭제</button><button class="btn sm ghost" id="xPx">취소</button>'
      :'<b>'+items.length+'개</b><button class="btn sm ghost" id="xPs">선택</button><button class="btn sm ghost danger" id="xDa">전체 삭제</button>')+'</div>':'')+groups.map(function(g){ var f=g.items[0];
    return '<div class="card xg"><div class="xg-h"><div><b>'+(f.mine?(f.to==='ME'?'나에게 보냄':'나 → '+esc(f.toLabel)):esc(f.fromName)+' → '+(f.to==='ALL'?'전체':'나'))+'</b>'+
      '<span class="muted">'+fmtTs(f.ts)+' · '+cnt(g.items)+'</span></div>'+
      '<div class="xg-a">'+(f.memo?'<button class="btn sm ghost" data-xcp="'+esc(g.k)+'">글 복사</button>':'')+(g.items.some(pic)?'<button class="btn sm" data-xall="'+esc(g.k)+'">전체 다운로드</button>':'')+(f.mine||can('users')?'<button class="btn sm ghost" data-xdelg="'+esc(g.k)+'">삭제</button>':'')+'</div></div>'+(f.memo?'<div class="xg-m">'+esc(f.memo)+'</div>':'')+
      '<div class="xg-g">'+g.items.filter(function(x){ return xPk||pic(x); }).map(function(x){ return '<button class="xt'+(xPk?(x.mine||can('users')?' pk':' off')+(xPk.indexOf(x.id)>=0?' on':''):'')+'" data-xid="'+esc(x.id)+'"'+(xPk?' aria-pressed="'+(xPk.indexOf(x.id)>=0)+'"':'')+' title="'+esc(x.name)+'">'+(x.thumb?'<img src="'+x.thumb+'" alt="'+esc(x.name)+'" loading="lazy">':'<span class="xs-doc">'+ICON.doc+'<small>'+esc(x.name||'글')+'</small></span>')+'</button>'; }).join('')+'</div></div>';
  }).join('');
  el.querySelectorAll('[data-xid]').forEach(function(b){ b.onclick=function(){ var i=b.dataset.xid; if(!xPk){ openXView(i); return; } if(!may.some(function(x){ return x.id===i; })){ toast('보낸 사람만 삭제할 수 있습니다.'); return; } var a=xPk.indexOf(i); if(a<0) xPk.push(i); else xPk.splice(a,1); drawXList(); }; });
  if($('xPs')) $('xPs').onclick=function(){ xPk=[]; drawXList(); };
  if($('xPx')) $('xPx').onclick=function(){ xPk=null; drawXList(); };
  if($('xPa')) $('xPa').onclick=function(){ xPk=xPk.length===may.length?[]:may.map(function(x){ return x.id; }); drawXList(); };
  if($('xPd')) $('xPd').onclick=function(){ xDelMany(may.filter(function(x){ return xPk.indexOf(x.id)>=0; }),this,''); };
  if($('xDa')) $('xDa').onclick=function(){ xDelMany(may,this,{all:'전체',in:'받은 사진',out:'보낸 사진'}[xView]); };
  el.querySelectorAll('[data-xcp]').forEach(function(b){ b.onclick=function(){ var z=X.items.filter(function(x){ return (x.batch||x.id)===b.dataset.xcp; })[0]; if(!z) return; copyText(z.memo); toast('글을 복사했습니다.'); }; });
  el.querySelectorAll('[data-xall]').forEach(function(b){ b.onclick=function(){ var its=X.items.filter(function(x){return (x.batch||x.id)===b.dataset.xall;}); dlMany(its,b); }; });
  el.querySelectorAll('[data-xdelg]').forEach(function(b){ b.onclick=function(){ var its=X.items.filter(function(x){return (x.batch||x.id)===b.dataset.xdelg;}); xDelMany(its,b,''); }; });
}
/* =====================================================================
   대화창 (관리자): 글과 사진을 주고받음. 자료는 사진 전달과 같은 것
   · PC: 앱 오른쪽에 따로 뜨는 창(주소에 ?chat=1). 새 창이 막혀 있으면 화면 안 오른쪽 아래에
   · 휴대폰: 화면 전체
   ===================================================================== */
var xc=null;   // {open,room,txt:{방:쓰던 글},files:[],jobs:[보내는 중]}
function xcPC(){ return window.matchMedia('(min-width:820px)').matches; }
function xcDesk(){ return !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)&&window.matchMedia('(hover:hover) and (pointer:fine)').matches; }   // 컴퓨터(창 폭이 좁아도)
var xcWant=false, xcW=null, xcCut=null, xcBC=null; try{ xcBC=new BroadcastChannel('fuelcell_chat'); xcBC.onmessage=function(e){ if(CHATW&&e.data==='out') window.close(); }; }catch(e){}
function xcShow(){ if(!xc){ openXPanel(); return; } if(CHATW) return; if(xc.open){ xcClose(); return; } if((xcPC()||xcDesk())&&!(xc.blk=!xcPop())) return; xcOpen(); }
function xcSplit(){ if(xcPop()){ xc.blk=false; xcClose(); } else toast('새 창이 막혀 있습니다. 주소창 오른쪽의 팝업 차단 표시를 눌러 허용해 주십시오.'); }
/* 앱 바로 오른쪽에 창을 띄움. 자리가 없으면 설치한 앱은 폭을 줄여 자리를 만들고, 인터넷 창은 화면 오른쪽 끝에 겹쳐서 */
function xcPop(){
  if(window.SAMPLE) return false;
  try{
    if(xcW&&!xcW.closed){ xcW.focus(); return true; }
    var W=400, L=screen.availLeft||0, T=screen.availTop||0, lim=L+screen.availWidth, right=window.screenX+window.outerWidth, H=Math.max(520,Math.min(760,window.outerHeight,screen.availHeight));
    var cut=right+W>lim&&bkApp&&lim-W-Math.max(L,window.screenX)>=840?[window.outerWidth,window.outerHeight,lim-W-Math.max(L,window.screenX)]:null;
    var w=window.open('','fuelcell_chat','popup=yes,width='+W+',height='+H+',left='+Math.round(Math.max(L,Math.min(right,lim-W)))+',top='+Math.round(Math.max(T,window.screenY)));
    if(!w) return false;
    if(w.location.href==='about:blank') w.location.replace(location.origin+location.pathname+'?chat=1');
    xcW=w; if(cut){ try{ window.resizeTo(cut[2],cut[1]); xcCut=cut; }catch(e){} } w.focus(); return true;
  }catch(e){ return false; }
}
/* 대화창을 닫으면 줄였던 앱 폭을 되돌림 (그사이 직접 바꾼 폭은 그대로) */
function xcBack(){ if(!xcCut||!xcW||!xcW.closed) return; var c=xcCut; xcCut=null; if(Math.abs(window.outerWidth-c[2])<24){ try{ window.resizeTo(c[0],c[1]); }catch(e){} } }
window.addEventListener('storage',function(e){ if(D&&X&&/^(xcseen_|xseen_|xmine)/.test(e.key||'')){ xUpdateBadge(); xcDraw(); } });   // 옆 창에서 읽으면 숫자도 같이 사라짐
/* 휴대폰: 자판이 올라오면 그만큼 줄여 글 칸이 가려지지 않게 */
function xcFit(){ var w=$('xc'), v=window.visualViewport; if(!w||!v) return; var full=!CHATW&&!xcPC(), low=$('xcL').scrollHeight-$('xcL').scrollTop-$('xcL').clientHeight<80; w.style.height=full?Math.round(v.height)+'px':''; w.style.top=full?Math.round(v.offsetTop)+'px':''; if(full&&low) $('xcL').scrollTop=$('xcL').scrollHeight; }
if(window.visualViewport){ visualViewport.addEventListener('resize',xcFit); visualViewport.addEventListener('scroll',xcFit); }
function xcSeen(){ try{ return JSON.parse((store()&&store().getItem('xcseen_'+D.user.name))||'{}'); }catch(e){ return {}; } }
function xcOf(x){ return x.to==='ME'||x.to==='ALL'?[x.to]:x.mine?x.to.split(','):[x.from]; }   // 어느 대화방의 글인지
function xcRooms(){
  var r=[['ALL','전체']], have={}; (X?X.people:[]).forEach(function(p,i,a){ have[p.sabun]=1; r.push([p.sabun,p.name+(a.some(function(o,j){ return j!==i&&o.name===p.name; })?' '+(p.dept||p.sabun):'')]); });
  (X?X.items:[]).forEach(function(x){ if(!x.mine&&x.from&&x.to!=='ALL'&&!have[x.from]){ have[x.from]=1; r.push([x.from,x.fromName]); } });
  r.push(['ME','나에게']); return r;
}
function xcNew(){ var o={}; if(X) xNewItems().forEach(function(x){ var k=xcOf(x)[0]; o[k]=(o[k]||0)+1; }); return o; }
function xcSave(){ try{ sstore().setItem('xc',JSON.stringify({o:xc.open?1:0,l:xc.ls?1:0,b:xc.blk?1:0,r:xc.room})); }catch(e){} }
function xcOff(){ [$('xc'),$('xcFab')].forEach(function(e){ if(e) e.remove(); }); if(xc) xc.files.concat.apply(xc.files,xc.jobs.map(function(j){ return j.files; })).forEach(function(f){ if(f.url) URL.revokeObjectURL(f.url); }); xc=null; try{ sstore().removeItem('xc'); }catch(e){} document.title=document.title.replace(/^\(\d+\+?\) /,''); }
function xcBoot(){
  if($('xcFab')) return;
  var s={}; try{ s=JSON.parse(sstore().getItem('xc')||'{}'); }catch(e){}
  xc={open:false,room:s.r||'',ls:!!s.l,txt:{},files:[],jobs:[],act:Date.now()};
  var b=document.createElement('button'); b.id='xcFab'; b.type='button'; b.innerHTML=ICON.chat+'<span>대화</span><em class="xbadge hidden"></em>'; b.onclick=xcShow; document.body.appendChild(b);
  xc.blk=!!s.b; if(CHATW||s.o&&(s.b||!xcDesk())||xcWant) xcOpen(true); xcWant=false;
}
function xcOpen(quiet){
  if(!xc||$('xc')) return; xc.open=true; xc.act=Date.now();
  var mob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent), w=document.createElement('section'); w.id='xc'; w.setAttribute('role','dialog'); w.setAttribute('aria-label','대화');
  xc.mob=mob; xc.tray=false; if(mob&&!(quiet&&xc.room)) xc.ls=true;
  w.innerHTML='<header>'+(mob?'<button type="button" id="xcBk" aria-label="대화 목록">'+CHEV_L+'</button>':'')+'<b id="xcTi">대화</b>'+(xcDesk()&&!CHATW&&!window.SAMPLE?'<button type="button" id="xcOut">창 분리</button>':'')+'<button type="button" id="xcAll">사진 모아보기</button><button type="button" id="xcX" aria-label="대화창 닫기" title="닫기">×</button></header><div class="xc-r" id="xcR"></div>'+(mob?'<div class="xc-ls" id="xcLs"></div>':'')+'<div class="xc-l" id="xcL" tabindex="0" aria-live="polite"></div>'+
    '<div class="xc-f hidden" id="xcF"></div>'+(mob?'<div class="xc-i mb"><button type="button" id="xcPl" aria-label="사진·파일 보내기" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button><textarea id="xcT" rows="1" maxlength="1000" placeholder="메시지 입력" aria-label="글"></textarea><button type="button" id="xcGo" aria-label="보내기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div>'+
      '<div class="xc-c hidden" id="xcC"><label><input type="file" id="xcGal" accept="image/*" multiple hidden><i>'+ICON.image+'</i>앨범</label><label><input type="file" id="xcCam" accept="image/*" capture="environment" hidden><i>'+ICON.transfer+'</i>촬영</label><label><input type="file" id="xcFile" multiple hidden><i>'+ICON.clip+'</i>파일</label></div>'
    :'<div class="xc-i"><label title="사진·파일" aria-label="사진·파일 첨부"><input type="file" id="xcFile" multiple hidden>'+ICON.clip+'</label><textarea id="xcT" rows="1" maxlength="1000" placeholder="글 쓰기, 사진 붙여넣기" aria-label="글"></textarea><button type="button" id="xcGo">보내기</button></div>');
  document.body.appendChild(w); $('xcFab').classList.add('hidden');
  if(!mob){ if(!xc.room||(X&&!xcNew()[xc.room])) xcPick0(); if(!X&&(!quiet||CHATW)) xc.pick=true; }
  $('xcX').onclick=xcClose; if($('xcOut')) $('xcOut').onclick=xcSplit; $('xcAll').onclick=openXPanel;
  ['xcCam','xcGal','xcFile'].forEach(function(i){ if($(i)) $(i).onchange=function(){ xcAdd(this.files); this.value=''; if(xc.tray) xcTray(false); }; });
  var t=$('xcT'), grow=function(){ t.style.height='auto'; t.style.height=Math.min(120,t.scrollHeight+2)+'px'; }; t.value=xc.txt[xc.room]||'';
  t.oninput=function(){ xc.txt[xc.room]=t.value; xc.act=Date.now(); grow(); if(mob) $('xc').classList.toggle('has',!!t.value.trim()||xc.files.length>0); };
  t.onkeydown=function(e){ if(e.key==='Enter'&&!mob&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){ e.preventDefault(); xcSend(); } };   // 한글 조합 중에는 보내지 않음
  $('xcGo').onclick=xcSend;
  if(mob){ $('xcGo').onpointerdown=function(e){ if(document.activeElement===t) e.preventDefault(); };   // 보내도 자판이 그대로 있게
    $('xcBk').onclick=xcList; $('xcPl').onclick=function(){ xcTray(!xc.tray); }; t.addEventListener('focus',function(){ xcTray(false); }); }
  w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!CHATW){ e.stopPropagation(); xcClose(); } });
  w.ondragover=function(e){ e.preventDefault(); w.classList.add('drop'); }; w.ondragleave=function(e){ if(!w.contains(e.relatedTarget)) w.classList.remove('drop'); };
  w.ondrop=function(e){ e.preventDefault(); w.classList.remove('drop'); if(e.dataTransfer.files.length) xcAdd(e.dataTransfer.files); };
  xcSave(); xcFiles(); xcFit(); xcDraw(true); if(!mob&&(!quiet||CHATW)) t.focus(); if(!quiet) loadX(false);
}
/* 처음 열 때: 새 글이 있는 방, 없으면 마지막 방 */
function xcPick0(){ var n=xcNew(), k=Object.keys(n), R=xcRooms().map(function(r){ return r[0]; }); if(k.length) xc.room=xcOf(xNewItems()[0])[0]; else if(!xc.room||(X&&R.indexOf(xc.room)<0)) xc.room=X&&!X.people.length?'ME':'ALL'; }
/* 휴대폰: 대화 목록 ↔ 대화방 */
function xcTray(on){ xc.tray=on; $('xcC').classList.toggle('hidden',!on); $('xcPl').classList.toggle('on',on); $('xcPl').setAttribute('aria-expanded',on); if(on) $('xcT').blur(); $('xcL').scrollTop=$('xcL').scrollHeight; }
function xcList(){ if(xc.tray) xcTray(false); xc.ls=true; $('xcT').blur(); xcSave(); xcDraw(); }
function xcGoRoom(k){ xc.ls=false; $('xc').classList.remove('ls'); xc.room=k; $('xcT').value=xc.txt[k]||''; $('xcT').oninput(); xcSave(); xcDraw(true); }
function xcMob(rm,n){
  var w=$('xc'), me=rm.filter(function(r){ return r[0]===xc.room; })[0]; w.classList.toggle('ls',xc.ls); w.classList.toggle('has',!!$('xcT').value.trim()||xc.files.length>0); $('xcTi').textContent=xc.ls||!me?'대화':me[1]; if(!xc.ls) return;
  if(!X){ $('xcLs').innerHTML='<p class="n">불러오는 중…</p>'; return; }
  var W=new Date(), td=W.toDateString(), L=rm.map(function(r){ var x=X.items.filter(function(i){ return xcOf(i).indexOf(r[0])>=0; }).reduce(function(a,i){ return !a||i.ts>a.ts?i:a; },null); return {k:r[0],n:r[1],x:x}; });
  var h=L.map(function(o){ var x=o.x, d=x&&new Date(x.ts), who=x&&o.k==='ALL'?(x.mine?'나: ':x.fromName+': '):'', tx=!x?(o.k==='ME'?'내 컴퓨터로 옮길 사진과 글':o.k==='ALL'?'대화창을 쓰는 모든 사람':'대화 시작하기'):who+(x.memo||(isImg(x.name,'')?'사진':x.name));
    return '<button type="button" data-xm="'+esc(o.k)+'"><i class="'+(o.k==='ALL'?'a':o.k==='ME'?'s':'')+'">'+esc(o.k==='ALL'?'전체':o.k==='ME'?'나':o.n.split(' ')[0].slice(-2))+'</i><span><b>'+esc(o.n)+'</b><small>'+esc(tx)+'</small></span><em>'+(d?(d.toDateString()===td?String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'):(d.getMonth()+1)+'월 '+d.getDate()+'일'):'')+(n[o.k]?'<u>'+n[o.k]+'</u>':'')+'</em></button>'; }).join('')+
    (X.people.length?'':'<p class="n">대화할 사람이 아직 없습니다.<br>관리 → 회원 목록에서 <b>대화창 사용</b>을 지정합니다.</p>');
  var el=$('xcLs'); if(el._h===h) return; el._h=h; el.innerHTML=h; el.querySelectorAll('[data-xm]').forEach(function(b){ b.onclick=function(){ xcGoRoom(b.dataset.xm); }; });
}
function xcClose(){ if(CHATW){ window.close(); return; } if(!$('xc')) return; xc.open=false; $('xc').remove(); $('xcFab').classList.remove('hidden'); xcSave(); xUpdateBadge(); }
function xcMark(){   // 보고 있는 방만 읽은 것으로
  if(!xc||!xc.open||xc.mob&&xc.ls||!X||document.visibilityState!=='visible') return;
  var m=X.items.reduce(function(a,x){ return xcOf(x).indexOf(xc.room)>=0?Math.max(a,x.ts):a; },0), s=xcSeen(); if(m>(s[xc.room]||0)){ s[xc.room]=m; try{ store().setItem('xcseen_'+D.user.name,JSON.stringify(s)); }catch(e){} }
}
function xcAdd(list){
  var max=((X&&X.maxMb)||20)*1048576, big=0;
  [].slice.call(list||[]).forEach(function(f){ if(xc.files.length>=30) return; if(f.size>max&&!isImg(f.name,f.type)){ big++; return; } xc.files.push({file:f,url:isImg(f.name,f.type)&&!/heic/i.test(f.type+f.name)?URL.createObjectURL(f):''}); });
  if(big) toast(big+'개는 용량('+(X?X.maxMb:20)+'MB)을 초과하여 제외되었습니다.'); xcFiles(); if(!$('xcCam')) $('xcT').focus();
}
function xcFiles(){
  var el=$('xcF'); el.classList.toggle('hidden',!xc.files.length);
  if(xc.mob) $('xc').classList.toggle('has',xc.files.length>0||!!$('xcT').value.trim());
  el.innerHTML=xc.files.map(function(f,i){ return '<div>'+(f.url?'<img src="'+f.url+'" alt="">':'<small>'+esc(f.file.name)+'</small>')+(f.url?'<button type="button" class="tn" data-t="'+i+'">'+ICON.turn+'돌리기</button>':'')+'<button type="button" data-i="'+i+'" aria-label="빼기">×</button></div>'; }).join('');
  el.querySelectorAll('[data-t]').forEach(function(b){ b.onclick=function(){ var me=xc; turnSel(xc.files[+b.dataset.t],function(){ if(xc===me&&$('xcF')) xcFiles(); }); }; });
  el.querySelectorAll('[data-i]').forEach(function(b){ b.onclick=function(){ var f=xc.files.splice(+b.dataset.i,1)[0]; if(f.url) URL.revokeObjectURL(f.url); xcFiles(); }; });
}
function xcSend(){
  var t=$('xcT').value.trim(); if(!t&&!xc.files.length) return;
  if(xc.files.some(function(f){ return f.turn; })){ var me=xc, rm=xc.room; turning(xc.files).then(function(){ if(xc===me&&xc.room===rm&&$('xcT')) xcSend(); }); return; }
  var j={k:Date.now().toString(36)+Math.random().toString(36).slice(2,6),room:xc.room,text:t,files:xc.files,st:'go',ts:Date.now()};
  xRememberBatch(j.k); xc.jobs.push(j); xc.files=[]; xc.txt[xc.room]=''; $('xcT').value=''; $('xcT').style.height='auto'; xc.act=Date.now(); xcFiles(); xcDraw(true); xcRun(j); if(!xc.mob||t) $('xcT').focus();
}
var xcQ=Promise.resolve();   // 쓴 차례대로 하나씩 보냄
function xcRun(j){
  var me=xc, tk=token, bad='';
  xcQ=xcQ.then(function(){
    var L=j.files.length?j.files:[null], p=Promise.resolve();
    L.forEach(function(f,i){ if(f&&f.ok) return; p=p.then(function(){
      if(token!==tk) return;
      return (f?prepX(f.file,'norm'):Promise.resolve({text:true})).then(function(d){ d.batch=j.k; d.key=j.k+'_'+i; d.to=j.room; d.memo=j.text; return call('addTransfer',tk,d); }).then(function(r){ if(!r.ok) bad=r.message||'보내지 못했습니다.'; else if(f) f.ok=true; },function(){ bad='인터넷 연결을 확인하십시오.'; }); }); });
    return p;
  }).then(function(){ if(xc!==me) return; j.st=bad?'bad':'done'; j.msg=bad; xcDraw(); if(!bad) return loadX(false); });
}
function xcDraw(end){
  if(xc) xc.jobs=xc.jobs.filter(function(j){ var gone=j.st==='done'&&X&&X.items.some(function(x){ return x.batch===j.k; }); if(gone) j.files.forEach(function(f){ if(f.url) URL.revokeObjectURL(f.url); }); return !gone; });
  var el=$('xcL'); if(!el) return; xcMark(); xUpdateBadge();
  var n=xcNew(), rm=xcRooms(), h=rm.map(function(r){ return '<button type="button" data-xr="'+esc(r[0])+'"'+(r[0]===xc.room?' class="on"':'')+'>'+esc(r[1])+(n[r[0]]?'<i>'+n[r[0]]+'</i>':'')+'</button>'; }).join('');
  if(xc.mob) xcMob(rm,n); else if($('xcR').dataset.h!==h){ $('xcR').dataset.h=h; $('xcR').innerHTML=h; $('xcR').querySelectorAll('button').forEach(function(b){ b.onclick=function(){ xc.pick=false; xc.room=b.dataset.xr; $('xcT').value=xc.txt[xc.room]||''; $('xcT').oninput(); xcSave(); xcDraw(true); if(!$('xcCam')) $('xcT').focus(); }; }); }
  if(!X){ el.innerHTML='<p class="n">불러오는 중…</p>'; return; }
  var live={}; xc.jobs.forEach(function(j){ live[j.k]=1; });
  var G=[], gi={}; X.items.slice().reverse().forEach(function(x){ if(live[x.batch]||xcOf(x).indexOf(xc.room)<0) return; var k=x.batch||x.id; if(gi[k]==null){ gi[k]=G.length; G.push([]); } G[gi[k]].push(x); });
  var day='', who='', W='일월화수목금토', out='<p class="n">'+X.keepDays+'일이 지나면 자동으로 삭제됩니다.</p>';
  G.forEach(function(g){ var f=g[0], d=new Date(f.ts), dl=(d.getMonth()+1)+'월 '+d.getDate()+'일 '+W[d.getDay()], pic=g.filter(function(x){ return x.name; }), many=f.mine&&f.to.indexOf(',')>0;
    if(dl!==day){ out+='<p class="d">'+dl+'</p>'; day=dl; who=''; }
    out+='<div class="m'+(f.mine?' me':'')+'">'+(!f.mine&&who!==f.from?'<b>'+esc(f.fromName)+'</b>':'')+(pic.length?'<div class="ph'+(pic.length>1?' g':'')+'">'+pic.map(function(x){ return '<button type="button" data-x="'+esc(x.id)+'" title="'+esc(x.name)+'">'+(x.thumb?'<img src="'+x.thumb+'" alt="'+esc(x.name)+'">':ICON.doc+'<span>'+esc(x.name)+'</span>')+'</button>'; }).join('')+'</div>':'')+
      (f.memo?'<div class="t">'+linkify(f.memo)+'</div>':'')+'<small>'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+(many?' · '+f.to.split(',').length+'명에게':'')+(pic.length>1?'<button type="button" data-dl="'+esc(f.batch)+'">모두 받기</button>':'')+(f.mine?'<button type="button" class="q" data-del="'+esc(f.batch||f.id)+'">삭제</button>':'')+'</small></div>'; who=f.mine?'':f.from; });
  if(!G.length&&!xc.jobs.some(function(j){ return j.room===xc.room; })) out+='<p class="n e">'+(xc.room==='ME'?'휴대폰에서 나에게 보낸 사진이 여기에 나옵니다.':!X.people.length?'대화할 사람이 아직 없습니다. 관리 → 회원 목록에서 대화창 사용을 지정합니다.':'주고받은 글이 없습니다.')+'</p>';
  xc.jobs.forEach(function(j){ if(j.room!==xc.room) return; out+='<div class="m me'+(j.st==='bad'?' bad':'')+'">'+(j.files.length?'<div class="ph'+(j.files.length>1?' g':'')+'">'+j.files.map(function(f){ return '<button type="button" disabled>'+(f.url?'<img src="'+f.url+'" alt="">':ICON.doc+'<span>'+esc(f.file.name)+'</span>')+'</button>'; }).join('')+'</div>':'')+(j.text?'<div class="t">'+linkify(j.text)+'</div>':'')+'<small>'+(j.st==='bad'?'보내지 못함 · '+esc(j.msg)+'<button type="button" data-re="'+j.k+'">다시 보내기</button><button type="button" data-no="'+j.k+'">취소</button>':j.st==='go'?'보내는 중…':'보냄')+'</small></div>'; });
  if(el._h===out&&!end) return;
  var low=end||el.scrollHeight-el.scrollTop-el.clientHeight<60; if(el._h!==out){ el._h=out; el.innerHTML=out; } if(low) el.scrollTop=el.scrollHeight;
  el.querySelectorAll('[data-x]').forEach(function(b){ b.onclick=function(){ openXView(b.dataset.x); }; });
  var of=function(k){ return X.items.filter(function(x){ return (x.batch||x.id)===k; }); }, job=function(k){ return xc.jobs.filter(function(j){ return j.k===k; })[0]; };
  el.querySelectorAll('[data-dl]').forEach(function(b){ b.onclick=function(){ dlMany(of(b.dataset.dl),b); }; });
  el.querySelectorAll('[data-del]').forEach(function(b){ b.onclick=function(){ xDelMany(of(b.dataset.del),b,''); }; });
  el.querySelectorAll('[data-re]').forEach(function(b){ b.onclick=function(){ var j=job(b.dataset.re); j.st='go'; xcDraw(true); xcRun(j); }; });
  el.querySelectorAll('[data-no]').forEach(function(b){ b.onclick=function(){ var j=job(b.dataset.no); xc.jobs.splice(xc.jobs.indexOf(j),1); xcDraw(); }; });
}
function xcBusy(){ return !!xc&&xc.jobs.some(function(j){ return j.st!=='done'; }); }
/* 여러 개 삭제: 100개씩 나누어 보냄 */
var xPk=null;   // 고르는 중이면 고른 사진 번호 목록
function xDelMany(its,btn,what){
  if(!its.length) return; var oth=its.filter(function(x){ return !(x.mine&&x.to==='ME'); }).length;
  if(!confirm((what?what+' ':'')+its.length+'개를 삭제하시겠습니까?'+(oth?' 보낸 사람과 받는 사람의 목록에서도 함께 삭제됩니다.':'')+' 필요한 사진은 먼저 내려받아 주십시오.')) return;
  var ids=its.map(function(x){ return x.id; }), n=0; btn.disabled=true; loading(true);
  var step=function(){ var c=ids.splice(0,100); if(!c.length) return Promise.resolve(); return call('deleteTransfers',token,c).then(function(r){ if(!r.ok) throw new Error(r.message); n+=r.n; return step(); }); };
  step().then(function(){ xPk=null; toast(n+'개를 삭제했습니다.'); },function(e){ toast(e&&e.message||'삭제하지 못했습니다. 다시 시도해 주십시오.'); }).then(function(){ loading(false); btn.disabled=false; loadX(true); });
}
/* =====================================================================
   사진 크게 보기: 두 손가락·두 번 누르기·마우스 휠·버튼으로 확대, 끌어서 이동
   ===================================================================== */
document.addEventListener('click',function(e){ var i=e.target.closest('.xv-img img:not(.blur),.hz-v img,[data-fp] img,[data-pv] img,.pt-v img'); if(i&&/^(blob:|data:)/.test(i.src)) zoomView(i.src,i.alt); });
function zoomView(src,alt){
  var m=document.createElement('div'); m.className='modal zm'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-label','사진 크게 보기');
  m.innerHTML='<img src="'+src+'" alt="'+esc(alt||'사진')+'" draggable="false"><div class="zm-b"><button type="button" data-z="-1" aria-label="작게">−</button><span>100%</span><button type="button" data-z="1" aria-label="크게">＋</button></div><button type="button" class="zm-x" data-close aria-label="닫기">×</button>';
  document.body.appendChild(m);
  var im=m.querySelector('img'), lb=m.querySelector('span'), s=1, x=0, y=0, P={}, last=0, moved=false, d0=0, s0=1, c0=null, MAX=6;
  var close=function(){ document.removeEventListener('keydown',key); m.remove(); }, key=function(e){ if(e.key==='Escape') close(); if(e.key==='+'||e.key==='=') at(s*1.5); if(e.key==='-') at(s/1.5); };
  document.addEventListener('keydown',key); m.querySelector('.zm-x').onclick=close; m.bkClose=close; bkSync();
  function put(){ var W=m.clientWidth, H=m.clientHeight, f=Math.min(W/(im.naturalWidth||W),H/(im.naturalHeight||H)), mx=Math.max(0,((im.naturalWidth||W)*f*s-W)/2), my=Math.max(0,((im.naturalHeight||H)*f*s-H)/2); x=Math.max(-mx,Math.min(mx,x)); y=Math.max(-my,Math.min(my,y)); im.style.transform='translate('+x+'px,'+y+'px) scale('+s+')'; lb.textContent=Math.round(s*100)+'%'; }
  function at(n,px,py){ n=Math.max(1,Math.min(MAX,n)); var cx=(px==null?m.clientWidth/2:px)-m.clientWidth/2, cy=(py==null?m.clientHeight/2:py)-m.clientHeight/2; x=cx-(cx-x)*n/s; y=cy-(cy-y)*n/s; s=n; put(); }   // 누른 곳을 중심으로
  m.querySelectorAll('[data-z]').forEach(function(b){ b.onclick=function(){ at(+b.dataset.z>0?s*1.5:s/1.5); }; });
  m.addEventListener('wheel',function(e){ e.preventDefault(); at(s*(e.deltaY<0?1.2:1/1.2),e.clientX,e.clientY); },{passive:false});
  m.addEventListener('pointerdown',function(e){ if(e.target.closest('button')) return; try{ m.setPointerCapture(e.pointerId); }catch(er){} P[e.pointerId]=[e.clientX,e.clientY]; var k=Object.keys(P); if(k.length===1) moved=false; if(k.length===2){ moved=true; var a=P[k[0]], b=P[k[1]]; d0=Math.hypot(a[0]-b[0],a[1]-b[1])||1; s0=s; c0=[(a[0]+b[0])/2,(a[1]+b[1])/2]; } });
  m.addEventListener('pointermove',function(e){ var o=P[e.pointerId]; if(!o) return; var dx=e.clientX-o[0], dy=e.clientY-o[1], k=Object.keys(P); if(k.length===1){ if(!moved&&Math.hypot(dx,dy)<6) return; moved=true; P[e.pointerId]=[e.clientX,e.clientY]; x+=dx; y+=dy; put(); return; }
    P[e.pointerId]=[e.clientX,e.clientY]; if(k.length!==2) return; var a=P[k[0]], b=P[k[1]], c=[(a[0]+b[0])/2,(a[1]+b[1])/2]; x+=c[0]-c0[0]; y+=c[1]-c0[1]; c0=c; at(s0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0,c[0],c[1]); });
  var up=function(e){ if(!P[e.pointerId]) return; delete P[e.pointerId]; if(e.type==='pointercancel'||moved||Object.keys(P).length) return; var t=Date.now(); if(t-last<320){ last=0; at(s>1.05?1:2.5,e.clientX,e.clientY); } else last=t; };
  m.addEventListener('pointerup',up); m.addEventListener('pointercancel',up);
}
function getXBlob(id){   // 돌려 둔 사진은 돌린 모습으로 (다운로드·복사·크게 보기 모두)
  return getXRaw(id).then(function(o){ var x=X&&X.items.filter(function(i){ return i.id===id; })[0], r=x&&x.rot||0; if(!r||!isImg(o.name,o.mime)) return o; if(o.t&&o.t.r===r) return o.t;
    return turnBlob(o.blob,r).then(function(b){ return o.t={blob:b,name:o.name.replace(/\.[^.]+$/,'')+'.jpg',mime:'image/jpeg',r:r}; }); });
}
function getXRaw(id){
  if(xBlobs[id]) return Promise.resolve(xBlobs[id]);
  return call('getTransferFile',token,id).then(function(r){ if(!r.ok) throw new Error(r.message);
    var bin=atob(r.data), arr=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    var o={blob:new Blob([arr],{type:r.mime}),name:r.name,mime:r.mime}; xBlobs[id]=o; return o; });
}
function saveBlob(o){ var u=URL.createObjectURL(o.blob), a=document.createElement('a'); a.href=u; a.download=o.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); },5000); }
function dlMany(its,btn){
  var n=0; btn.disabled=true; var t=btn.textContent;
  var chain=Promise.resolve();
  its.forEach(function(x){ chain=chain.then(function(){ return getXBlob(x.id).then(function(o){ saveBlob(o); n++; btn.textContent=n+'/'+its.length; return new Promise(function(r){ setTimeout(r,350); }); }).catch(function(e){ toast(e.message||'다운로드하지 못했습니다. 잠시 후 다시 시도해 주십시오.'); }); }); });
  chain.then(function(){ btn.disabled=false; btn.textContent=t; toast(n+'개를 다운로드했습니다.'); });
}
function openXView(id){
  var x=X.items.filter(function(i){return i.id===id;})[0]; if(!x) return;
  var mdl=modal('<div class="xv"><div class="xv-img" id="xvImg">'+(x.thumb?'<img src="'+x.thumb+'" class="blur" alt="">':'')+'<span class="xv-l">원본 불러오는 중…</span></div>'+
    '<div class="xv-n"><b>'+esc(x.name)+'</b><span class="muted">'+fsize(x.size)+' · '+fmtTs(x.ts)+'</span>'+(x.memo?'<div class="xg-m">'+esc(x.memo)+'</div>':'')+'</div>'+
    '<div class="xv-a"><button class="btn" id="xvDl">다운로드</button>'+(isImg(x.name)?'<button class="btn ghost" id="xvTn" disabled>'+ICON.turn+'<span>돌리기</span></button>':'')+
    (isImg(x.name)&&window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write?'<button class="btn ghost" id="xvCp">이미지 복사</button>':'')+
    (navigator.canShare?'<button class="btn ghost" id="xvSh">공유·저장</button>':'')+
    ((x.mine||can('users'))?'<button class="btn ghost danger" id="xvDel">삭제</button>':'')+'<button class="btn ghost" data-close>닫기</button></div></div>');
  var show=function(){ return getXBlob(id).then(function(o){ if(isImg(o.name,o.mime)&&$('xvImg')){ $('xvImg').innerHTML='<img src="'+URL.createObjectURL(o.blob)+'" alt="'+esc(o.name)+'"><span class="xv-z">사진을 누르면 크게 보기</span>'; } else if($('xvImg')) $('xvImg').innerHTML='<div class="xs-doc big">'+ICON.doc+'<small>'+esc(o.name)+'</small></div>';  if($('xvTn')) $('xvTn').disabled=false; }).catch(function(e){ if($('xvImg')) $('xvImg').innerHTML='<div class="empty">'+esc(e.message||'불러오지 못했습니다.')+'</div>'; }); };
  show();
  if($('xvTn')) $('xvTn').onclick=function(){ var b=this, was=x.rot||0; b.disabled=true; b.lastChild.textContent='돌리는 중…';
    x.rot=(was+1)%4;
    show().then(function(){ return getXRaw(id); }).then(function(o){ return loadImg(o.blob); }).then(function(L){ var t=turnImg(L.im,x.rot,320,0.6).c.toDataURL('image/jpeg',0.6); URL.revokeObjectURL(L.u); return call('turnTransfer',token,id,x.rot,t).then(function(r){ if(!r.ok) throw new Error(r.message); x.thumb=t; if(xc) xcDraw(); }); })
      .catch(function(e){ x.rot=was; toast(e&&e.message&&/[가-힣]/.test(e.message)?e.message:'저장하지 못했습니다. 인터넷 연결을 확인하십시오.'); return show(); }).then(function(){ b.disabled=false; b.lastChild.textContent='돌리기'; }); };
  $('xvDl').onclick=function(){ getXBlob(id).then(saveBlob).catch(function(e){ toast(e.message); }); };
  if($('xvCp')) $('xvCp').onclick=function(){ getXBlob(id).then(function(o){ return loadImg(o.blob).then(function(L){ var c=drawTo(L.im,6000,1).c; return new Promise(function(res){ c.toBlob(res,'image/png'); }); }); })
    .then(function(png){ return navigator.clipboard.write([new ClipboardItem({'image/png':png})]); }).then(function(){ toast('이미지가 복사되었습니다.'); }).catch(function(){ toast('이 브라우저에서는 복사를 지원하지 않습니다.'); }); };
  if($('xvSh')) $('xvSh').onclick=function(){ getXBlob(id).then(function(o){ var f=new File([o.blob],o.name,{type:o.mime}); if(navigator.canShare({files:[f]})) return navigator.share({files:[f],title:o.name}); saveBlob(o); }).catch(function(){}); };
  if($('xvDel')) $('xvDel').onclick=function(){ if(!confirm('해당 파일을 삭제하시겠습니까?')) return; call('deleteTransfer',token,id).then(function(r){ if(!r.ok){toast(r.message);return;} mdl.close(); toast('삭제되었습니다.'); loadX(true); }); };
}
/* 안드로이드 갤러리 → 공유 → 퓨얼셀팀 앱으로 받은 사진 */
function loadShared(){
  if(!window.caches) return;
  caches.open('share-inbox').then(function(c){ return c.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ return c.match(k).then(function(r){ return r.blob().then(function(b){ return new File([b],decodeURIComponent(r.headers.get('X-Name')||'사진.jpg'),{type:b.type}); }); }); }))
      .then(function(files){ keys.forEach(function(k){ c.delete(k); }); if(files.length&&xc&&xc.open){ xcAdd(files); toast(files.length+'개를 불러왔습니다. 위에서 받는 사람을 고른 뒤 보내기를 누르십시오.'); } }); }); });
  try{ history.replaceState(history.state,'',location.pathname+'#'+(route||'home')); }catch(e){}
}

/* =====================================================================
   조직도 (조직도 탭: 번호 / 이름 / 직책 / 파트 / 상위번호 / 담당업무 / 연락처)
   연락처는 서버가 직원·관리자 로그인일 때만 보내 줍니다 (게스트는 빈 값).
   ===================================================================== */
function renderOrg(){
  var org=D.org, byId={}; org.forEach(function(p){byId[p.id]=p;});
  var roots=org.filter(function(p){return !p.parent||!byId[p.parent];});
  var guest=!can('phone');
  function man(p){ return String(p.name).trim()!=='공석'; }   // 빈자리는 인원에서 뺌
  function kids(id){return org.filter(function(p){return p.parent===id;});}
  function desc(id,out){ kids(id).forEach(function(c){ out.push(c); desc(c.id,out); }); return out; }
  function tel(p,cls){ return p.phone?'<a class="'+(cls||'')+'" href="tel:'+esc(String(p.phone).replace(/[^0-9+]/g,''))+'">'+esc(p.phone)+'</a>':''; }
  function node(p,cls){ return '<div class="node '+cls+(man(p)?'':' vac')+'" data-q="'+esc(p.name+' '+p.title+' '+(p.part||'')+' '+(p.role||''))+'"><div class="t">'+esc(p.title)+'</div><div class="n">'+esc(p.name)+'</div>'+
    (p.role?'<div class="r">'+esc(p.role)+'</div>':'')+tel(p,'ph')+'</div>'; }
  var sub=[esc(D.info['팀명']||''),'총 '+org.filter(man).length+'명']; if(D.info['조직도기준일']) sub.push(esc(D.info['조직도기준일'])+' 기준');
  var h='<div class="page-h"><h1>조직도 · 비상연락망</h1><p>'+sub.join(' · ')+'</p></div>';
  if(guest) h+='<div class="notice"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><div>연락처는 직원 로그인 후 확인할 수 있습니다.</div></div>';
  h+='<div class="org-tools"><input id="orgq" type="search" placeholder="이름, 직책, 담당 구역 검색" autocomplete="off"></div>';
  h+='<div class="card"><div class="org">';
  roots.forEach(function(r){
    h+=node(r,'lead');
    var heads=kids(r.id);
    if(heads.length){
      h+='<div class="vline"></div><div class="parts">';
      heads.forEach(function(p){
        var ms=desc(p.id,[]), groups=[], gi={};
        ms.forEach(function(m){ var k=m.role||''; if(!(k in gi)){gi[k]=groups.length;groups.push([k,[]]);} groups[gi[k]][1].push(m); });
        h+='<div class="part"><h3>'+esc(p.part||p.title)+'<small>'+ms.concat(p).filter(man).length+'명</small></h3>'+node(p,'head');
        groups.forEach(function(g){
          h+='<div class="grp">'+(g[0]?'<h4>'+esc(g[0])+'</h4>':'')+'<div class="members">';
          g[1].forEach(function(m){
            h+='<div class="mem" data-q="'+esc(m.name+' '+m.title+' '+(m.part||'')+' '+(m.role||''))+'"><b>'+esc(m.name)+'<small>'+esc(m.title)+'</small></b>'+tel(m)+'</div>';
          });
          h+='</div></div>';
        });
        h+='</div>';
      });
      h+='</div>';
    }
  });
  h+='</div></div>';
  $('main').innerHTML=h;
  $('orgq').addEventListener('input',function(){
    var q=this.value.trim();
    Array.prototype.forEach.call(document.querySelectorAll('.org [data-q]'),function(el){
      var on=q&&el.getAttribute('data-q').indexOf(q)>=0;
      el.classList.toggle('hit',!!on); el.classList.toggle('dim',!!q&&!on);
    });
    var first=document.querySelector('.org .hit'); if(first) first.scrollIntoView({block:'center',behavior:'smooth'});
  });
}

/* =====================================================================
   재고실사
   · 직원: 담당으로 지정된 품목이 위치 순서로 나옴. 위치 한 줄씩 수량 입력 → 저장
   · 저장한 품목은 전산과 맞으면 초록, 다르면 노랑. 맞는지만 서버가 알려 줌
   · 서버가 새 버전(stk.v>=2)이 아니면 예전처럼 품번 단위로 동작
   · 저장은 휴대폰에 먼저 보관하고 뒤에서 전송 (인터넷이 끊겨도 입력이 사라지지 않음)
   · 전산 수량은 관리자에게만 옴 (서버가 직원에게는 보내지 않음)
   ===================================================================== */
var stk=null, stkQ='', stkF='all', stkA={who:{},from:'',to:'',s:'',f:'all'}, stkTab='board', stkAF='all', stkMax=100, stkTimer=null, stkBusy=false, stkPast=null, stkPastId=null, stkRe=null, stkDraft=null, stkSending=false, stkGen=0, STK_KEY='stk_queue';
var STK_EX='품번\t품명\t위치\t전산수량\nSAMPLE-001\t(연습) 육각볼트 M8\tA-01-01\t120\nSAMPLE-001\t(연습) 육각볼트 M8\tB-02-03\t80\nSAMPLE-002\t(연습) 평와셔 M8\tA-01-02\t500\nSAMPLE-003\t(연습) 가스켓\tA-02-01\t36\nSAMPLE-004\t(연습) 호스 클램프\tA-03-02\t64\nSAMPLE-005\t(연습) 커넥터\tB-01-01\t45\nSAMPLE-006\t(연습) 브래킷\tC-01-04\t18';
/* 화면 자료를 다음에 새로 받게 함 (그사이 오던 옛 응답은 버림) */
function stkStale(){ if(stk) stk.ver=''; stkGen++; }
function stkAdmin(){ return isAdmin()&&can('stockAdmin'); }
function stkQueue(){ try{ return JSON.parse(store().getItem(STK_KEY)||'[]'); }catch(e){ return []; } }
function stkSetQueue(q){ try{ q.length?store().setItem(STK_KEY,JSON.stringify(q)):store().removeItem(STK_KEY); return true; }catch(e){ return false; } }
function stkMine(q){ return q.filter(function(x){ return x.user===D.user.name; }); }
function cmpKo(a,b){ return String(a).localeCompare(String(b),'ko',{numeric:true}); }
function n0(v){ return v==null?'-':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:3}); }
function r6(x){ return Math.round(x*1e6)/1e6; }
function cmpLoc(a,b){ return (a?0:1)-(b?0:1)||cmpKo(a,b); }   // 위치가 없는 줄은 맨 뒤
/* 아직 전송하지 못한 입력을 반영한 줄 목록 */
function stkRows(items,cur){
  var pend={};
  if(stk&&cur&&stk.cur&&cur.id===stk.cur.id) stkMine(stkQueue()).forEach(function(q){ if(q.id===cur.id) q.counts.forEach(function(c){ pend[c.n]={q:q,qty:c.qty}; }); });
  return items.map(function(r){ var x=pend[r.n]; if(!x||x.q.p!==r.p) return r; var o={}; for(var k in r) o[k]=r[k]; o.st='완료'; o.mine=true; o.who=D.user.name; o.memo=x.q.memo; o.qty=x.qty; o.chk=''; o.wait=true; return o; });
}
/* 품번별로 묶고 맞음·틀림 판정 */
function stkGroups(items,cur){
  var map={}, out=[], uniq=function(a){ return a.filter(function(x,i){ return x&&a.indexOf(x)===i; }); };
  stkRows(items,cur).forEach(function(r){ var k='k'+r.p, g=map[k]; if(!g){ g=map[k]={p:r.p,nm:r.nm,rows:[]}; out.push(g); } g.rows.push(r); });
  out.forEach(function(g){
    g.rows.sort(function(a,b){ return cmpLoc(a.loc,b.loc); });
    var f=function(k){ return g.rows.reduce(function(a,r){ return a+(r[k]||0); },0); }, has=function(st){ return g.rows.some(function(r){ return r.st===st; }); };
    g.done=g.rows.every(function(r){ return r.st==='완료'; }); g.st=g.done?'완료':has('실사중')?'실사중':has('재확인')?'재확인':'';
    g.wait=g.rows.some(function(r){ return r.wait; }); g.mine=g.rows.every(function(r){ return r.mine; });
    g.who=uniq(g.rows.map(function(r){ return g.st==='실사중'&&r.st!=='실사중'?'':r.who; })).join(', '); g.asgWho=uniq(g.rows.map(function(r){ return r.asgWho; })).join(', ');
    g.memo=uniq(g.rows.map(function(r){ return r.memo; })).join(' / '); g.at=g.rows.reduce(function(a,r){ return r.at>a?r.at:a; },''); g.tries=g.rows.reduce(function(a,r){ return Math.max(a,r.tries||0); },0);
    g.sys=r6(f('sys')); g.qty=g.done?r6(f('qty')):null; g.diff=g.done?r6(g.qty-g.sys):null;
    g.res=!g.done?'todo':g.diff!==0?'diff':(cur.mode==='loc'&&g.rows.some(function(r){ return r6((r.qty||0)-(r.sys||0))!==0; }))?'loc':'ok';
    var pv=g.rows.filter(function(r){ return r.prev!=null; }); g.prev=pv.length?r6(g.rows.reduce(function(a,r){ return a+(r.prev!=null?r.prev:r.qty||0); },0)):null; g.prevWho=uniq(pv.map(function(r){ return r.prevWho; })).join(', ');
  });
  return out.sort(function(a,b){ return cmpLoc(a.rows[0].loc,b.rows[0].loc)||cmpKo(a.p,b.p); });
}
/* 실사하기 화면에서 세는 단위: 위치 한 줄 (예전 서버면 품번) */
function stkNew(){ return !!(stk&&stk.v>=2); }
function stkUnits(){
  var L=stkNew()?stkRows(stk.items,stk.cur).map(function(r){ return {p:r.p,nm:r.nm,n:r.n,rows:[r],st:r.st,who:r.who,mine:r.mine,memo:r.memo||'',done:r.st==='완료',wait:!!r.wait,chk:r.st==='완료'&&r.mine&&!r.wait?r.chk||'':'',tries:r.tries||0,asg:r.asg}; }):stkGroups(stk.items,stk.cur);
  L.forEach(function(g){ g.k=g.n==null?g.p:g.p+'#'+g.n; });
  if(stkAdmin()&&stkNew()){ var me=stk.me, mine=L.filter(function(g){ return g.asg&&g.asg===me; }); if(mine.length) L=mine; }   // 관리자도 본인 담당이 있으면 그것만
  return L.sort(function(a,b){ return cmpLoc(a.rows[0].loc,b.rows[0].loc)||cmpKo(a.p,b.p); });
}
function stkBad(g){ return g.st==='재확인'||g.chk==='diff'; }
function stkStats(G){
  var s={all:G.length,done:0,ok:0,loc:0,diff:0,todo:0,run:0,re:0,rate:null};
  G.forEach(function(g){ if(g.st==='실사중') s.run++; if(g.st==='재확인') s.re++; if(!g.done){ s.todo++; return; } s.done++; s[g.res]++; });
  if(s.done) s.rate=(s.ok+s.loc)/s.done*100;
  return s;
}
/* 엑셀과 같게 반올림. 100%가 아닌데 100%로 보이지는 않게 함 */
function pct1(v){ return v==null?'-':(v<100?Math.min(99.9,Math.round(v*10)/10):v).toFixed(1)+'%'; }

function renderStock(){
  $('main').innerHTML='<div class="page-h"><h1>재고실사</h1></div><div id="stkBody"><div class="empty">불러오는 중…</div></div>';
  clearInterval(stkTimer);
  stkTimer=setInterval(function(){ if(route!=='stock'||!D){ clearInterval(stkTimer); return; } if(document.visibilityState==='visible'){ stkFlush(); ptFlush(); stkLoad(false); } },12000);
  if(stk) stkDraw();
  var re=stkRe; stkRe=null;   // 새로고침 전에 지난 실사 결과를 보고 있었으면 다시 엶
  stkFlush(); stkLoad(true).then(function(){ if(re&&stk&&stkAdmin()) return call('getStockResult',token,re).then(function(r){ if(r.ok&&route==='stock'&&!stkPast){ stkPast=r; stkPastId=re; stkPastDraw(); } }).catch(function(){}); }); ptFlush(); ptLoad().catch(function(){});
}
function stkLoad(showErr){
  if(stkBusy) return Promise.resolve(); stkBusy=true; var gen=stkGen;
  return call('getStock',token,stk?stk.ver:'').then(function(r){ stkBusy=false; if(!D) return; if(gen!==stkGen) return stkLoad(showErr);
    if(!r.ok){ if(showErr) toast(r.message||'불러오지 못했습니다.'); return; }
    if(r.same){ return; }
    var idle=stk&&!stk.cur&&!r.cur&&stk.past.length===r.past.length;
    stk=r; if(D) D.stock=r.cur?{title:r.cur.title}:null;
    if(route==='stock'&&!idle&&!stkPast) stkDraw();
  }).catch(function(){ stkBusy=false; if(showErr&&route==='stock'){ if(!stk&&$('stkBody')) $('stkBody').innerHTML='<div class="card empty">불러오지 못했습니다. 인터넷 연결을 확인해 주십시오.</div>'; else toast('인터넷 연결을 확인해 주십시오.'); } });
}
/* 보관해 둔 입력을 하나씩 전송 */
var stkClm={};   // '실사 중' 표시를 보내는 중인 품목: 표시가 끝난 다음 수량을 보냄 (순서가 바뀌지 않게)
function stkFlush(){
  if(stkSending||!D||!token) return; var q=stkMine(stkQueue()).filter(function(x){ return !stkClm[x.id+'|'+x.p+'|'+(x.n==null?'':x.n)]; })[0]; if(!q) return;
  stkSending=true;
  call('saveStock',token,q).then(function(r){
    stkSending=false; if(r.expired||(!r.ok&&/서버 오류/.test(r.message||''))) return;   // 다시 시도할 수 있게 그대로 둠
    stkSetQueue(stkQueue().filter(function(x){ return x.cid!==q.cid; }));
    if(!r.ok) modal('<h2>저장되지 않았습니다</h2><p style="margin-top:10px;line-height:1.7">품번 <b>'+esc(q.p)+'</b><br>입력 수량 '+q.counts.map(function(c){ return n0(c.qty); }).join(' / ')+'<br>'+esc(r.message)+'</p><p class="muted" style="margin-top:6px">관리자에게 알려 주십시오.</p><div class="acts"><button class="btn" data-close>확인</button></div>');
    else{
      if(stk) stk.items.forEach(function(i){ if(stk.cur&&stk.cur.id===q.id&&i.p===q.p&&!r.dup) q.counts.forEach(function(c){ if(c.n===i.n){ i.st='완료'; i.mine=true; i.who=D.user.name; i.memo=q.memo; i.qty=c.qty; i.chk=r.chk||''; i.tries=(i.tries||0)+1; } }); });
      if(r.message) toast(r.message); else if(r.chk==='diff') toast((q.loc?q.loc+' · ':'')+q.p+'  전산 수량과 다릅니다. 다시 확인해 주십시오.');
    }
    stkStale(); if(route==='stock'&&!stkPast) stkDraw();
    if(stkMine(stkQueue()).length) stkFlush(); else stkLoad(false);
  }).catch(function(){ stkSending=false; if(route==='stock'&&!stkPast) stkDraw(); });
}
window.addEventListener('online',function(){ stkFlush(); });

function stkDraw(){
  var b=$('stkBody'); if(!b||!stk) return;
  var act=document.activeElement, foc=act&&act.id==='stkQ', pos=foc?act.selectionStart:0;
  if(!stk.cur){ stkAdmin()?stkStartForm(b):b.innerHTML='<div class="card empty">진행 중인 재고실사가 없습니다.</div>'; return; }
  if(!stkPast&&act&&act.tagName==='SELECT'&&b.contains(act)) return;   // 담당을 고르는 중에는 다시 그리지 않음
  var adm=stkAdmin(); if(!adm||(stkTab==='assign'&&!stkNew())) stkTab=adm?'board':'count';
  var cnt=stkTab==='count', G=cnt?stkUnits():stkGroups(stk.items,stk.cur), s=stkStats(G), wait=stkMine(stkQueue()).length, w=s.all?s.done/s.all*100:0, nw=stkNew(), un=cnt&&nw?'품목':'품번', df=cnt?G.filter(function(g){ return g.chk==='diff'; }).length:0;
  var h='<div class="card kprog"><div class="kt"><b>'+esc(stk.cur.title)+'</b><span>'+n0(s.done)+' / '+n0(s.all)+' '+un+'</span></div><div class="kbar"><i style="width:'+w+'%"></i></div>'+
    '<div class="muted">'+(cnt&&nw&&stk.cur.asg&&!adm?'내 담당 · ':'')+'남은 '+un+' '+n0(s.todo)+(s.run?' · 실사 중 '+s.run:'')+(s.re?' · 재확인 '+s.re:'')+(df?' · 수량 다름 '+n0(df):'')+'</div>'+
    (wait?'<div class="kwait">전송 대기 '+wait+'건 · 휴대폰에 보관 중이며 연결되면 자동으로 전송됩니다.</div>':'')+(ptWait.length?'<div class="kwait">사진 '+ptWait.length+'장 전송 대기</div>':'')+'</div>';
  if(adm) h+='<div class="seg" style="margin-bottom:12px"><button data-kt2="board" class="'+(stkTab==='board'?'on':'')+'">집계</button>'+(nw?'<button data-kt2="assign" class="'+(stkTab==='assign'?'on':'')+'">담당 지정</button>':'')+'<button data-kt2="count" class="'+(stkTab==='count'?'on':'')+'">실사하기</button></div>';
  h+=stkTab==='board'?stkBoard(G,s,false):stkTab==='assign'?stkAsgHtml():stkCountHtml(G,s);
  b.innerHTML=h;
  b.querySelectorAll('[data-kt2]').forEach(function(x){ x.onclick=function(){ stkTab=x.dataset.kt2; stkQ=''; stkMax=100; stkDraw(); }; });
  if(stkTab==='board') stkBoardBind(G,s,stk.cur,false); else if(stkTab==='assign') stkAsgBind(); else stkCountBind(G);
  if(foc&&$('stkQ')){ $('stkQ').focus(); try{ $('stkQ').setSelectionRange(pos,pos); }catch(e){} }
}
function stkHit(g){ if(!stkQ) return true; var q=stkQ.toLowerCase(); return (g.p+' '+g.nm+' '+g.rows.map(function(r){ return r.loc; }).join(' ')).toLowerCase().indexOf(q)>=0; }
function stkSearchBind(redraw){ if($('stkQ')) $('stkQ').oninput=function(){ stkQ=this.value.trim(); stkMax=100; redraw(); }; }

/* ---------- 실사하기 (직원) ---------- */
function stkInF(g){ return stkF==='mine'?g.done&&g.mine:stkF==='todo'?!g.done:stkF==='bad'?stkBad(g):!g.done||g.mine; }
function stkCountHtml(G,s){
  var c=function(f){ var o=stkF, n; stkF=f; n=G.filter(stkInF).length; stkF=o; return n; }, bad=c('bad');
  return '<div class="org-tools"><input id="stkQ" type="search" placeholder="품번, 품명, 위치 검색" value="'+esc(stkQ)+'"></div><div class="filters">'+
    [['all','전체',c('all')],['todo','남은 품목',s.todo],['bad','다시 확인',bad],['mine','완료',c('mine')]].filter(function(f){ return f[0]!=='bad'||bad||stkF==='bad'; }).map(function(f){ return '<button data-kf="'+f[0]+'" class="'+(stkF===f[0]?'on':'')+'">'+f[1]+' '+n0(f[2])+'</button>'; }).join('')+'</div><div id="stkList"></div>';
}
function stkState(g){
  if(g.st==='실사중') return g.mine?'<span class="kst go">이어서 입력</span>':'<span class="kst run">실사 중<br>'+esc(g.who)+'</span>';
  if(g.st==='재확인') return '<span class="kst Y">재확인<br>요청</span>';
  if(!g.done) return '<span class="kst go">수량 입력</span>';
  if(g.wait) return '<span class="kst N">전송 대기</span>';
  if(g.chk==='diff') return '<span class="kst Y">수량 다름<br>'+(g.tries>1?g.tries+'번 입력':'다시 확인')+'</span>';
  if(g.chk==='part') return '<span class="kst N">입력 완료<br>다른 위치 남음</span>';
  return '<span class="kst '+(g.chk==='ok'||!stkNew()?'G':'N')+'">'+(g.chk==='ok'?'일치':'완료<br>'+esc(g.who))+'</span>';
}
function stkCountBind(G){
  var nw=stkNew();
  document.querySelectorAll('[data-kf]').forEach(function(b){ b.onclick=function(){ stkF=b.dataset.kf; stkMax=100; stkDraw(); }; });
  var list=function(){
    var L=G.filter(function(g){ return stkInF(g)&&stkHit(g); });   // 항상 위치 순서
    $('stkList').innerHTML=!L.length?'<div class="card empty">'+(!G.length&&stk.cur.asg?'지정된 품목이 없습니다. 관리자에게 확인해 주십시오.':stkF==='todo'&&!stkQ?'남은 품목이 없습니다.':'해당하는 품목이 없습니다.')+'</div>':'<div class="klist">'+L.slice(0,stkMax).map(function(g){
      var lock=!g.mine&&(g.st==='실사중'||g.done), r0=g.rows[0], loc='<span class="kloc">'+g.rows.map(function(r){ return '<i>'+esc(r.loc||'위치 없음')+(g.done&&g.mine?' · '+n0(r.qty):'')+'</i>'; }).join('')+'</span>';
      return '<button class="kit'+(lock?' lock':g.chk==='ok'?' ok':stkBad(g)?' df':'')+'" data-kp="'+esc(g.p)+'" data-kk="'+esc(g.k)+'"'+(lock?' aria-disabled="true"':'')+'>'+(can('parts')?ptThumb(g.p):'')+'<span class="ki">'+(nw?'<span class="kl">'+esc(r0.loc||'위치 없음')+'</span>':'')+'<b>'+esc(g.p)+'</b><small>'+esc(g.nm||'-')+'</small>'+(nw?(g.done&&g.mine?'<span class="kn">입력 '+n0(r0.qty)+'</span>':''):loc)+'</span>'+stkState(g)+'</button>'; }).join('')+'</div>'+(L.length>stkMax?'<button class="btn ghost kmore" id="stkMore">더 보기 ('+n0(L.length-stkMax)+')</button>':'');
    document.querySelectorAll('[data-kk]').forEach(function(b){ b.onclick=function(e){ if(e.target.closest('.pt-t.on')&&partBy['k'+b.dataset.kp]){ ptOpen(partBy['k'+b.dataset.kp]); return; } var g=G.filter(function(x){ return x.k===b.dataset.kk; })[0];
      if(b.classList.contains('lock')){ toast(g.who+(g.done?'님이 실사를 마친 품목입니다.':'님이 실사 중인 품목입니다.')); return; }
      if(g.wait){ toast('전송이 끝난 뒤 수정할 수 있습니다.'); return; }
      stkOpen(g,L); }; });
    if($('stkMore')) $('stkMore').onclick=function(){ stkMax+=200; list(); };
  };
  var list0=list; list=function(){ list0(); ptFillTh(); }; list(); stkSearchBind(list);
}
function stkOpen(g,L){
  var id=stk.cur.id, edit=g.done, bad=g.chk==='diff', nw=stkNew();
  var md=modal('<h2>'+esc(g.p)+'</h2><p class="muted" style="margin:4px 0 12px;font-size:15px">'+esc(g.nm||'')+(g.st==='재확인'?' · 재확인 요청 품목':'')+'</p>'+(bad?'<div class="kwait" style="margin:0 0 12px">'+(g.tries>1?g.tries+'번 입력했으나 전산 수량과 다릅니다. 다시 세어도 같으면 그대로 두고 메모에 이유를 적어 주십시오.':'전산 수량과 다릅니다. 다시 세어 입력해 주십시오.')+' 앞에 입력한 수량 '+n0(g.rows[0].qty)+'</div>':'')+(can('parts')?'<div id="kqP"></div>':'')+
    g.rows.map(function(r,i){ return '<div class="kq"><label for="kq'+i+'">'+esc(r.loc||'위치 없음')+'</label><input class="inp" id="kq'+i+'" data-n="'+r.n+'" type="text" inputmode="decimal" autocomplete="off" placeholder="수량" value="'+(edit&&!bad&&r.qty!=null?r.qty:'')+'"></div>'; }).join('')+
    (g.rows.length>1?'<div class="kq"><label>합계</label><b id="kqSum" style="font-size:22px">-</b></div>':'')+
    '<label class="f" for="kqM">메모 (선택)</label><input class="inp" id="kqM" maxlength="200" placeholder="파손, 다른 위치에서 발견한 수량 등" value="'+esc(edit?g.memo:'')+'">'+
    '<p class="kinfo" id="kqI">바로 입력하고 저장할 수 있습니다.</p><div class="err" id="kqE"></div>'+
    '<div class="acts"><button class="btn ghost" id="kqX">취소</button><button class="btn ghost" id="kqS">저장</button>'+(edit?'':'<button class="btn" id="kqN">저장 후 다음</button>')+'</div>',{locked:true,nofocus:can('parts')});
  var pb=$('kqP')?ptBox($('kqP'),g.p,false):null;
  var ins=[].slice.call(md.el.querySelectorAll('[data-n]')), alive=true, claimed=false;
  function num(t){ t=String(t).replace(/[,\s]/g,''); return /^\d+(\.\d+)?$/.test(t)?Number(t):null; }
  function sum(){ if($('kqSum')){ var v=ins.map(function(i){ return num(i.value); }); $('kqSum').textContent=v.some(function(x){ return x!=null; })?n0(v.reduce(function(a,x){ return a+(x||0); },0)):'-'; } }
  function ready(msg,off){ $('kqI').textContent=msg; $('kqI').classList.toggle('off',!!off); }
  sum(); ins.forEach(function(i,k){ i.oninput=sum; i.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); if(ins[k+1]) ins[k+1].focus(); else i.blur(); } }; });
  function setLocal(st){ stk.items.forEach(function(i){ if(i.p===g.p&&(g.n==null||i.n===g.n)){ i.st=st; i.mine=!!st&&st!=='재확인'; i.who=i.mine?D.user.name:''; } }); }
  function release(){ call('releaseStock',token,id,g.p,g.n).then(function(){ stkStale(); stkLoad(false); }).catch(function(){}); }
  var ck=id+'|'+g.p+'|'+(g.n==null?'':g.n), saved=false; stkClm[ck]=true;
  call('claimStock',token,id,g.p,g.n).then(function(r){
    delete stkClm[ck]; if(saved){ stkFlush(); return; }
    if(!alive){ if(r.ok&&alive===false&&!claimed) release(); return; }
    if(r.ok){ claimed=true; ready('다른 직원에게는 「실사 중」으로 표시됩니다.'); return; }
    if(/서버 오류/.test(r.message||'')){ ready('실사 중 표시를 하지 못했습니다. 입력한 수량은 저장됩니다.',true); return; }
    alive=null; md.close(); toast(r.message); stkStale(); stkLoad(false);
  }).catch(function(){ delete stkClm[ck]; if(saved){ stkFlush(); return; } if(alive) ready('인터넷 연결이 없습니다. 저장하면 휴대폰에 보관했다가 연결되면 전송합니다.',true); });
  $('kqX').onclick=function(){ alive=false; md.close(); if(claimed){ setLocal(edit?'완료':g.st==='실사중'?'':g.st); stkDraw(); release(); } };
  function save(next){
    var c=ins.map(function(i){ return {n:Number(i.dataset.n),qty:num(i.value)}; }), bad=c.findIndex(function(x){ return x.qty==null; });
    if(bad>=0){ $('kqE').textContent='모든 위치의 수량을 입력해 주십시오. 없으면 0을 입력합니다.'; ins[bad].focus(); return; }
    if(pb&&pb.busy()){ $('kqE').textContent='사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.'; return; }
    if(pb&&!edit&&!ptPics(g.p).length&&!confirm('등록된 사진이 없는 품번입니다. 사진 없이 저장하시겠습니까?')) return;
    var q=stkQueue(); q.push({id:id,p:g.p,n:g.n,loc:nw?g.rows[0].loc:'',counts:c,memo:$('kqM').value.trim(),cid:Date.now().toString(36)+Math.random().toString(36).slice(2,10),user:D.user.name});
    if(!stkSetQueue(q)){ $('kqE').textContent='휴대폰 저장 공간이 부족합니다. 화면을 닫지 말고 관리자에게 알려 주십시오.'; return; }
    alive=null; saved=true; md.close(); setLocal('완료'); stkFlush(); stkDraw();
    if(!next){ toast('저장했습니다.'); return; }
    var i=L.indexOf(g), order=L.slice(i+1).concat(L.slice(0,i)), now=stkUnits();
    for(var k=0;k<order.length;k++){ var x=now.filter(function(y){ return y.k===order[k].k; })[0]; if(x&&!x.done&&(x.st!=='실사중'||x.mine)){ stkOpen(x,L.map(function(y){ return y===order[k]?x:y; })); return; } }
    toast('저장했습니다. 남은 품목이 없습니다.');
  }
  $('kqS').onclick=function(){ save(false); }; if($('kqN')) $('kqN').onclick=function(){ save(true); };
}

/* ---------- 담당 지정 (관리자) ---------- */
function stkAsgRows(){ return stkRows(stk.items,stk.cur).slice().sort(function(a,b){ return cmpLoc(a.loc,b.loc)||cmpKo(a.p,b.p); }); }
function stkStaffNm(u){ return u.n+((stk.staff||[]).filter(function(x){ return x.n===u.n; }).length>1?' ('+u.s+')':''); }
function stkOpts(sel,none){ return '<option value="">'+none+'</option>'+(stk.staff||[]).map(function(u){ return '<option value="'+esc(u.s)+'"'+(u.s===sel?' selected':'')+'>'+esc(stkStaffNm(u))+'</option>'; }).join(''); }
/* 위치 순서를 지키며 비슷한 개수로 나눔. 같은 위치는 한 사람에게 */
function stkSplit(rows,ppl){
  var blocks=[], locs={}; rows.forEach(function(r){ locs[r.loc]=1; });
  var byLoc=Object.keys(locs).length>=ppl.length; rows.forEach(function(r){ var b=blocks[blocks.length-1]; if(b&&byLoc&&r.loc&&b[0].loc===r.loc) b.push(r); else blocks.push([r]); });
  var out=[], cum=0, k=0, inK=0; blocks.forEach(function(b,i){
    var left=blocks.length-i, want=rows.length*(k+1)/ppl.length;
    if(inK&&k<ppl.length-1&&(cum+b.length/2>want||left<=ppl.length-1-k)){ k++; inK=0; }
    b.forEach(function(r){ out.push([r.n,ppl[k]]); }); cum+=b.length; inK++; });
  return out;
}
function stkAsgHtml(){
  var R=stkAsgRows(), by={}, none=0, locs=[], sel=function(id,v,first){ return '<select class="inp" id="'+id+'"><option value="">'+first+'</option>'+locs.map(function(l){ return '<option'+(l===v?' selected':'')+'>'+esc(l)+'</option>'; }).join('')+'</select>'; };
  R.forEach(function(r){ if(r.loc&&locs.indexOf(r.loc)<0) locs.push(r.loc); if(!r.asg){ none++; return; } var x=by[r.asg]=by[r.asg]||{n:0,d:0,bad:0,a:r.loc,z:r.loc,who:r.asgWho}; x.n++; x.z=r.loc; if(r.st==='완료') x.d++; if(r.chk==='diff') x.bad++; });
  var K=Object.keys(by).sort(function(a,b){ return cmpLoc(by[a].a,by[b].a); });
  return '<div class="card kasg"><h2>똑같이 나누기</h2><p class="muted">실사할 직원을 선택하면 위치 순서대로 비슷한 개수씩 나눕니다.</p><div class="kppl">'+(stk.staff||[]).map(function(u){ return '<button data-pw="'+esc(u.s)+'" aria-pressed="'+!!stkA.who[u.s]+'" class="'+(stkA.who[u.s]?'on':'')+'">'+esc(stkStaffNm(u))+'</button>'; }).join('')+'</div><button class="btn" id="kaSplit">나누기</button></div>'+
    '<div class="card kasg"><h2>위치로 지정</h2><p class="muted">시작 위치부터 끝 위치까지 한 사람에게 지정합니다.</p><div class="kmap"><label>시작 위치'+sel('kaF',stkA.from,'선택')+'</label><label>끝 위치'+sel('kaT',stkA.to,'선택')+'</label><label>담당<select class="inp" id="kaS">'+stkOpts(stkA.s,'선택')+'</select></label></div><button class="btn" id="kaR" style="margin-top:12px">지정</button></div>'+
    '<div class="card kasg"><h2>지정 현황</h2>'+(K.length?K.map(function(k){ var x=by[k]; return '<div class="kpast"><div><b>'+esc(x.who)+'</b><small>'+esc(x.a||'위치 없음')+(x.z!==x.a?' ~ '+esc(x.z||'위치 없음'):'')+'</small></div><span>'+n0(x.d)+' / '+n0(x.n)+(x.bad?' <span class="kst Y">다름 '+n0(x.bad)+'</span>':'')+'</span></div>'; }).join('')+(none?'<div class="kwait">담당이 없는 품목 '+n0(none)+'개는 직원 화면에 나오지 않습니다.</div>':'')+'<button class="btn sm ghost danger" id="kaC" style="margin-top:12px">지정 모두 해제</button>':'<p class="muted">지정된 담당이 없습니다. 지정하기 전에는 모든 직원에게 전체 품목이 나옵니다.</p>')+'</div>'+
    '<div class="org-tools"><input id="stkQ" type="search" placeholder="품번, 품명, 위치 검색" value="'+esc(stkQ)+'"></div><div class="filters">'+[['all','전체',R.length],['none','담당 없음',none]].map(function(f){ return '<button data-kaf="'+f[0]+'" class="'+(stkA.f===f[0]?'on':'')+'">'+f[1]+' '+n0(f[2])+'</button>'; }).join('')+'</div><div id="stkList"></div>';
}
function stkAsgSend(list,quiet){
  if(!list.length){ toast('지정할 품목이 없습니다.'); return; }
  if(!quiet) loading(true);
  call('assignStock',token,stk.cur.id,list).then(function(r){ if(!quiet) loading(false); if(!r.ok) toast(r.message); else if(!quiet) toast('담당을 지정했습니다.'); stkStale(); stkLoad(true); }).catch(function(){ if(!quiet) loading(false); toast('처리하지 못했습니다. 다시 시도해 주십시오.'); stkStale(); stkLoad(true); });
}
function stkAsgBind(){
  var R=stkAsgRows(), open=R.filter(function(r){ return r.st!=='완료'; });
  document.querySelectorAll('[data-pw]').forEach(function(b){ b.onclick=function(){ var k=b.dataset.pw; stkA.who[k]=!stkA.who[k]; b.classList.toggle('on',stkA.who[k]); b.setAttribute('aria-pressed',stkA.who[k]); }; });
  $('kaSplit').onclick=function(){ var P=(stk.staff||[]).map(function(u){ return u.s; }).filter(function(k){ return stkA.who[k]; }); if(!P.length){ toast('직원을 선택해 주십시오.'); return; }
    if(open.some(function(r){ return r.asg; })&&!confirm('이미 지정한 담당을 새로 나눕니다. 실사를 마친 품목은 그대로 둡니다.')) return; stkAsgSend(stkSplit(open,P)); };
  [['kaF','from'],['kaT','to'],['kaS','s']].forEach(function(x){ $(x[0]).onchange=function(){ stkA[x[1]]=this.value; this.blur(); }; });
  $('kaR').onclick=function(){ if(!stkA.from||!stkA.to||!stkA.s){ toast('시작 위치, 끝 위치, 담당을 모두 선택해 주십시오.'); return; }
    var a=stkA.from, z=stkA.to; if(cmpLoc(a,z)>0){ var t=a; a=z; z=t; }
    stkAsgSend(open.filter(function(r){ return r.loc&&cmpLoc(r.loc,a)>=0&&cmpLoc(r.loc,z)<=0; }).map(function(r){ return [r.n,stkA.s]; })); };
  if($('kaC')) $('kaC').onclick=function(){ if(confirm('담당 지정을 모두 해제하시겠습니까? 모든 직원에게 전체 품목이 나옵니다.')) stkAsgSend(R.filter(function(r){ return r.asg; }).map(function(r){ return [r.n,'']; })); };
  document.querySelectorAll('[data-kaf]').forEach(function(b){ b.onclick=function(){ stkA.f=b.dataset.kaf; stkMax=100; stkDraw(); }; });
  var list=function(){
    var L=R.filter(function(r){ return (stkA.f==='all'||!r.asg)&&stkHit({p:r.p,nm:r.nm,rows:[r]}); });
    $('stkList').innerHTML=!L.length?'<div class="card empty">해당하는 품목이 없습니다.</div>':'<div class="card kasl">'+L.slice(0,stkMax).map(function(r){ return '<div class="kar"><div><span class="kl">'+esc(r.loc||'위치 없음')+'</span><b>'+esc(r.p)+'</b><small>'+esc(r.nm)+'</small></div>'+(r.st==='완료'?'<span class="muted">완료 · '+esc(r.who)+'</span>':'<select class="inp" data-as="'+r.n+'" aria-label="담당">'+(r.asg&&!(stk.staff||[]).some(function(u){ return u.s===r.asg; })?'<option selected value="'+esc(r.asg)+'">'+esc(r.asgWho)+'</option>':'')+stkOpts(r.asg,'담당 없음')+'</select>')+'</div>'; }).join('')+'</div>'+(L.length>stkMax?'<button class="btn ghost kmore" id="stkMore">더 보기 ('+n0(L.length-stkMax)+')</button>':'');
    if($('stkMore')) $('stkMore').onclick=function(){ stkMax+=200; list(); };
    document.querySelectorAll('[data-as]').forEach(function(x){ x.onchange=function(){ var v=x.value, n=Number(x.dataset.as), u=(stk.staff||[]).filter(function(y){ return y.s===v; })[0]; x.blur(); stk.items.forEach(function(i){ if(i.n===n){ i.asg=v; i.asgWho=u?u.n:''; } }); stkAsgSend([[n,v]],true); stkDraw(); }; });
  };
  list(); stkSearchBind(list);
}

/* ---------- 집계 (관리자) ---------- */
var STK_RES={ok:['G','일치'],loc:['Y','위치 차이'],diff:['R','차이'],todo:['N','미실사']};
function stkResChip(g){ if(!g.done&&g.st==='실사중') return '<span class="kst run">실사 중</span>'; if(g.st==='재확인') return '<span class="kst Y">재확인</span>'; var r=STK_RES[g.res]; return '<span class="kst '+r[0]+'">'+r[1]+'</span>'; }
function sgn(v){ return v==null?'':v>0?'+'+n0(v):n0(v); }
function stkBoard(G,s,past){
  var t=function(l,v,u){ return '<div class="ktile"><span>'+l+'</span><b>'+v+(u?'<small>'+u+'</small>':'')+'</b></div>'; };
  return '<div class="ktiles">'+t('일치',n0(s.ok))+t('차이',n0(s.diff))+(s.loc?t('위치 차이',n0(s.loc)):'')+t('미실사',n0(s.todo))+t('품목 일치율',pct1(s.rate))+'</div>'+
    '<div class="kacts"><button class="btn sm" id="stkX">엑셀 내려받기</button>'+(past?(can('report')&&can('hazard')?'<button class="btn sm ghost" id="stkK">KPI 엑셀 채우기</button>':''):(s.diff+s.loc?'<button class="btn sm ghost" id="stkRA">차이 품번 모두 재확인</button>':'')+'<button class="btn sm ghost danger" id="stkEnd">실사 종료</button>')+'</div>'+
    '<div class="org-tools"><input id="stkQ" type="search" placeholder="품번, 품명, 위치 검색" value="'+esc(stkQ)+'"></div><div class="filters">'+
    [['all','전체',s.all],['diff','차이',s.diff],['loc','위치 차이',s.loc],['ok','일치',s.ok],['todo','미실사',s.todo],['run','실사 중',s.run],['re','재확인',s.re]].filter(function(f){ return f[2]||f[0]==='all'||f[0]===stkAF; }).map(function(f){ return '<button data-ka="'+f[0]+'" class="'+(stkAF===f[0]?'on':'')+'">'+f[1]+' '+n0(f[2])+'</button>'; }).join('')+'</div><div id="stkList"></div>'+
    '<p class="muted" style="margin-top:10px;line-height:1.7">실사를 마친 품번 기준입니다. 품목 일치율 = 합계 수량이 맞은 품번 ÷ 실사한 품번.</p>';
}
function stkBoardBind(G,s,cur,past){
  var redraw=past?stkPastDraw:stkDraw;
  document.querySelectorAll('[data-ka]').forEach(function(b){ b.onclick=function(){ stkAF=b.dataset.ka; stkMax=100; redraw(); }; });
  $('stkX').onclick=function(){ stkExport(G,s,cur); };
  if($('stkK')) $('stkK').onclick=kfForm;
  function recheck(ps){ loading(true); call('recheckStock',token,cur.id,ps).then(function(r){ loading(false); toast(r.ok?r.count+'개 품번을 재확인으로 돌렸습니다.':r.message); stkStale(); stkLoad(true); }).catch(function(){ loading(false); toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); }
  if($('stkRA')) $('stkRA').onclick=function(){ var L=G.filter(function(g){ return g.res==='diff'||g.res==='loc'; }); if(confirm('차이가 있는 '+L.length+'개 품번을 다시 세도록 돌립니다. 지금 수량은 「이전 수량」으로 남습니다.')) recheck(L.map(function(g){ return g.p; })); };
  if($('stkEnd')) $('stkEnd').onclick=function(){ if(!confirm((s.todo?'아직 세지 않은 품번이 '+s.todo+'개 있습니다. ':'')+'실사를 종료하시겠습니까? 결과는 보관되며 다시 열 수 있습니다.')) return;
    loading(true); call('endStock',token,cur.id).then(function(r){ loading(false); if(!r.ok) toast(r.message); stkStale(); stkLoad(true); }).catch(function(){ loading(false); toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); };
  var list=function(){
    var L=G.filter(function(g){ return stkHit(g)&&(stkAF==='all'||(stkAF==='run'?g.st==='실사중':stkAF==='re'?g.st==='재확인':g.res===stkAF)); });
    if(!L.length){ $('stkList').innerHTML='<div class="card empty">해당하는 품번이 없습니다.</div>'; return; }
    $('stkList').innerHTML='<div class="card ktbl"><table><thead><tr><th>품번 / 품명</th><th>위치</th><th class="r">전산</th><th class="r">실사</th><th class="r">차이</th><th>결과</th><th>실사자</th><th></th></tr></thead><tbody>'+L.slice(0,stkMax).map(function(g){
      var many=g.rows.length>1, info=[g.done&&g.memo?'메모: '+g.memo:'',g.tries>1?g.tries+'번 입력':'',g.prev!=null?'이전 '+n0(g.prev)+' ('+g.prevWho+')':''].filter(Boolean).join(' · ');
      return '<tr><td><b>'+esc(g.p)+'</b><small>'+esc(g.nm)+(info?'<br>'+esc(info):'')+'</small></td><td>'+(many?g.rows.length+'곳':esc(g.rows[0].loc||'-'))+'</td><td class="r" data-l="전산">'+n0(g.sys)+'</td><td class="r" data-l="실사">'+n0(g.qty)+'</td><td class="r'+(g.diff?' df':'')+'" data-l="차이">'+(g.done?sgn(g.diff):'-')+'</td><td>'+stkResChip(g)+'</td><td>'+(g.who?esc(g.who):g.asgWho?'<span class="muted">담당 '+esc(g.asgWho)+'</span>':'')+(g.done&&g.at?'<small>'+esc(g.at.slice(5))+'</small>':'')+'</td><td class="r">'+
        (past?'':g.done&&!g.wait?'<button class="btn sm ghost" data-kr="'+esc(g.p)+'">재확인</button>':g.st==='실사중'&&!g.mine?'<button class="btn sm ghost" data-ku="'+esc(g.p)+'">잠금 해제</button>':'')+'</td></tr>'+
        (many?g.rows.map(function(r){ var rd=r.st==='완료', d=rd&&cur.mode==='loc'?r6((r.qty||0)-(r.sys||0)):null; return '<tr class="sub"><td></td><td>'+esc(r.loc||'-')+'</td><td class="r" data-l="전산">'+(cur.mode==='loc'?n0(r.sys):'')+'</td><td class="r" data-l="실사">'+(rd?n0(r.qty):'-')+'</td><td class="r'+(d?' df':'')+'" data-l="차이">'+(d==null?'':sgn(d))+'</td><td></td><td>'+(r.who?esc(r.who):r.asgWho?'<span class="muted">담당 '+esc(r.asgWho)+'</span>':'')+'</td><td></td></tr>'; }).join(''):''); }).join('')+'</tbody></table></div>'+(L.length>stkMax?'<button class="btn ghost kmore" id="stkMore">더 보기 ('+n0(L.length-stkMax)+')</button>':'');
    if($('stkMore')) $('stkMore').onclick=function(){ stkMax+=200; list(); };
    document.querySelectorAll('[data-kr]').forEach(function(b){ b.onclick=function(){ recheck([b.dataset.kr]); }; });
    document.querySelectorAll('[data-ku]').forEach(function(b){ b.onclick=function(){ if(!confirm('다른 직원이 입력 중일 수 있습니다. 잠금을 해제하시겠습니까?')) return; call('releaseStock',token,cur.id,b.dataset.ku).then(function(r){ if(!r.ok) toast(r.message); stkStale(); stkLoad(true); }).catch(function(){ toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); }; });
  };
  list(); stkSearchBind(list);
}

/* ---------- 실사 시작 (관리자) ---------- */
/* 엑셀에서 복사한 표 읽기 (따옴표로 감싼 줄바꿈 칸 포함) */
function parseTsv(t){
  var rows=[], row=[], c='', q=false; t=String(t).replace(/\r\n?/g,'\n');
  for(var i=0;i<t.length;i++){ var ch=t[i];
    if(q){ if(ch==='"'){ if(t[i+1]==='"'){ c+='"'; i++; } else q=false; } else c+=ch; }
    else if(ch==='"'&&c===''&&/"(\t|\n|$)/.test(t.slice(i+1))) q=true;
    else if(ch==='\t'){ row.push(c); c=''; } else if(ch==='\n'){ row.push(c); rows.push(row); row=[]; c=''; } else c+=ch; }
  if(c!==''||row.length){ row.push(c); rows.push(row); }
  return rows.map(function(r){ return r.map(function(x){ return x.replace(/\s+/g,' ').trim(); }); }).filter(function(r){ return r.some(function(x){ return x; }); });
}
var STK_COLS=[['p','품번',[/품번|품목\s*(코드|번호)|자재\s*(코드|번호)|part\s*(no|num|code)|^p\/?n$|item\s*(no|code)|material/i]],['nm','품명',[/품명|자재명|품목명|part\s*name|description|명칭/i]],['loc','위치',[/위치|로케이션|^loc|location|저장\s*(위치|빈)|^bin|선반|랙/i]],['sys','전산 수량',[/전산|현\s*재고|장부/i,/재고\s*(수량|량)?$/i,/수량|q'?ty|quantity/i]]];
function stkGuess(rows){
  var h=rows[0]||[], used={}, m={}, n=0;
  STK_COLS.forEach(function(c){ m[c[0]]=-1; c[2].some(function(re){ return h.some(function(x,i){ if(!used[i]&&re.test(x)){ m[c[0]]=i; used[i]=1; n++; return true; } return false; }); }); });
  if(n>=2) return {head:true,map:m};
  STK_COLS.forEach(function(c,i){ m[c[0]]=i<h.length?i:-1; }); return {head:false,map:m};
}
function toNum(t){ t=String(t==null?'':t).replace(/[,\s₩원]/g,''); return /^\(\d+(\.\d+)?\)$/.test(t)?-Number(t.slice(1,-1)):/^[-+]?\d*\.?\d+$/.test(t)?Number(t):null; }
var STK_NEED=[['품번','필수','자재마다 정해진 번호','ABC-1001'],['위치','필수','자재가 놓인 선반이나 구역. 직원이 찾아가고 담당을 나누는 기준','A-01-03'],['전산 수량','필수','전산에 있는 수량. 직원에게는 보이지 않음','120'],['품명','권장','자재 이름. 단위가 다르면 이름 뒤에 표시','육각볼트 M8 (EA)']];
function stkForm(){
  var G=[['칸','구분','적는 내용','예시']].concat(STK_NEED,[['','','',''],['주의','','한 줄에 품번 하나, 위치 하나를 적습니다.',''],['','','같은 품번이 두 위치에 있으면 두 줄로 나누어 적습니다.',''],['','','전산 수량은 실사를 시작하기 직전에 뽑은 자료를 사용합니다.',''],['','','[재고실사] 시트에 적은 뒤, 제목 줄까지 표 전체를 복사해 앱의 재고실사 화면에 붙여넣습니다.','']]);
  saveBlob({blob:makeXlsx([['재고실사',[['품번','품명','위치','전산 수량']],[22,34,18,14],[4,4,4,2]],['작성 방법',G,[14,9,74,22]]]),name:'재고실사_양식.xlsx'}); toast('빈 양식을 내려받았습니다.');
}
/* 제목 줄 위의 줄(문서 제목 등)은 버림 */
function stkTop(rows){ for(var i=0;i<Math.min(20,rows.length);i++){ var g=stkGuess(rows.slice(i,i+1)); if(g.head&&g.map.p>=0) return rows.slice(i); } return rows; }
function stkTsv(rows){ return rows.map(function(r){ return r.map(function(v){ return v[0]==='"'?'"'+v.replace(/"/g,'""')+'"':v; }).join('\t'); }).join('\n'); }
/* 이어서 붙여넣은 표를 앞의 표와 같은 칸 순서로 맞춤 */
function stkMore(text,more,map){
  var A=parseTsv(text), B=stkTop(parseTsv(more)), g=stkGuess(B), w=A.reduce(function(a,r){ return Math.max(a,r.length); },0);
  if(g.head) B=B.slice(1).map(function(r){ var o=[]; for(var i=0;i<w;i++) o.push(''); STK_COLS.forEach(function(c){ var k=c[0]; if(map[k]>=0&&g.map[k]>=0) o[map[k]]=r[g.map[k]]||''; }); return o; });
  return stkTsv(A.concat(B));
}
/* 엑셀 첫 시트를 붙여넣기와 같은 글로 바꿈 */
function stkFile(f){
  return new Response(f).arrayBuffer().then(function(a){ return readXlsx(a); }).then(function(W){
    var C=W[Object.keys(W)[0]]||{}, rows=[], w=0; Object.keys(C).forEach(function(k){ var m=k.match(/^([A-Z]+)(\d+)$/); if(!m) return; var c=m[1].split('').reduce(function(n,q){ return n*26+q.charCodeAt(0)-64; },0)-1, v=C[k]; if(c>=60||v==null||typeof v==='object') return; (rows[m[2]-1]=rows[m[2]-1]||[])[c]=String(v).replace(/\s+/g,' ').trim(); if(c>=w) w=c+1; });
    rows=rows.filter(function(r){ return r&&r.some(function(v){ return v; }); }).map(function(r){ var o=[]; for(var i=0;i<w;i++) o.push(r[i]||''); return o; });
    rows=stkTop(rows);
    if(rows.length<2) throw new Error('첫 시트에 품목이 없습니다. 제목 줄 아래에 품목을 적었는지 확인해 주십시오.');
    return stkTsv(rows); });
}
function stkStartForm(b){
  var today=new Date(), ti=today.getFullYear()+'년 '+(today.getMonth()+1)+'월 정기 재고실사', d=stkDraft||(stkDraft={title:ti,text:'',map:null,mode:null});
  b.innerHTML='<div class="card kform"><h2>새 실사 시작</h2>'+
    '<label class="f" for="skT">제목</label><input class="inp" id="skT" maxlength="60" value="'+esc(d.title)+'">'+
    '<label class="f" for="skP">재고 목록</label><div id="skB"><ol class="kstep"><li>엑셀에서 <b>제목 줄까지</b> 표를 선택해 복사 (Ctrl+C)</li><li>아래 칸을 누르고 붙여넣기 (Ctrl+V)</li></ol>'+
    '<div class="kxl"><table><tr>'+['품번','품명','위치','전산 수량'].map(function(x){ return '<th>'+x+'</th>'; }).join('')+'</tr><tr><td>ABC-1001</td><td>육각볼트 M8</td><td>A-01-03</td><td>120</td></tr></table></div>'+
    '<p class="err" id="skM2"></p><textarea class="inp" id="skP" spellcheck="false" placeholder="여기를 누르고 Ctrl+V"></textarea>'+
    '<div class="kfile"><button class="btn sm ghost" id="skD">빈 양식 내려받기</button><button class="btn sm ghost" id="skEx">연습용 예시 넣기</button><button class="btn sm ghost" id="skU">엑셀 파일로 넣기</button><button class="btn sm ghost" id="skNo" hidden>취소</button><input type="file" id="skI" accept=".xlsx" hidden></div></div>'+
    '<div class="err" id="skE" role="alert"></div><div id="skV"></div></div>'+
    (stk.past.length?'<div class="card"><h2 style="margin-bottom:10px">지난 실사</h2>'+stk.past.map(function(x){ return '<div class="kpast"><div><b>'+esc(x.title)+'</b><small>'+esc(x.start)+' ~ '+esc(x.end)+'</small></div><button class="btn sm ghost" data-kv="'+esc(x.id)+'">결과 보기</button><button class="btn sm ghost" data-ko="'+esc(x.id)+'">다시 열기</button><button class="btn sm ghost danger" data-kd="'+esc(x.id)+'">삭제</button></div>'; }).join('')+'</div>':'');
  var add=false; $('skT').oninput=function(){ d.title=this.value; };
  /* 붙여넣으면 칸을 접고 목록을 보여 줌. 손으로 적을 때는 칸을 그대로 둠 */
  function box(on,more){ add=!!more; $('skB').hidden=!on; $('skNo').hidden=!(on&&d.text); $('skP').value=on&&!d.text?'':d.fold?'':d.text; $('skM2').textContent=more?'추가할 표를 붙여넣으면 지금 목록 아래에 붙습니다.':''; if(on&&d.text) $('skP').focus(); }
  function put(x){ var rows=stkTop(parseTsv(x)); if(!rows.length) return; if(add&&d.text) d.text=stkMore(d.text,x,d.map); else { d.text=stkTsv(rows); d.map=null; } d.mode=null; d.fold=true; box(false); view(); $('skV').scrollIntoView({behavior:'smooth',block:'start'}); }
  $('skP').oninput=function(e){ if(e&&/^insertFrom(Paste|Drop)/.test(e.inputType||'')&&(d.fold||!d.text||/[\t\n]/.test(this.value))){ put(this.value); return; } if(d.fold) return; d.text=this.value; d.map=d.mode=null; view(); };
  $('skNo').onclick=function(){ box(false); };
  box(!d.fold);
  $('skD').onclick=stkForm; $('skU').onclick=function(){ $('skI').click(); };
  $('skI').onchange=function(){ var f=this.files[0], e=$('skE'); this.value=''; e.textContent=''; if(!f) return; loading(true);
    stkFile(f).then(function(t){ loading(false); if(!$('skP')) return; add=false; put(t); toast('엑셀 내용을 불러왔습니다. 확인한 뒤 실사 시작을 눌러 주십시오.'); },function(x){ loading(false); e.textContent=x&&/[가-힣]/.test(x.message)?x.message:KU_BAD; }); };
  $('skEx').onclick=function(){ if(d.text&&!confirm('입력한 자료를 지우고 예시를 넣으시겠습니까?')) return; add=false; put(STK_EX); d.title=$('skT').value='연습용 실사'; };
  function view(){
    var v=$('skV'), rows=parseTsv(d.text); if(!rows.length){ v.innerHTML=''; return; }
    var g=stkGuess(rows); if(!d.map) d.map=g.map; var m=d.map, body=g.head?rows.slice(1):rows, w=rows.reduce(function(a,r){ return Math.max(a,r.length); },0);
    var get=function(r,k){ return m[k]>=0?(r[m[k]]||''):''; };
    var L=body.filter(function(r){ return get(r,'p'); }), miss=body.length-L.length, noq=0, noloc=0, by={}, same={}, dup=0;
    var out=L.map(function(r){ var q=toNum(get(r,'sys')), p=get(r,'p'), l=get(r,'loc'); if(q==null) noq++; if(!l) noloc++; (by['k'+p]=by['k'+p]||[]).push(q); if(same[p+'\t'+l]) dup++; same[p+'\t'+l]=1; return [p,get(r,'nm'),l,q]; });
    var P=Object.keys(by), multi=P.filter(function(k){ return by[k].length>1; });
    if(multi.length&&!d.mode) d.mode=multi.every(function(k){ return by[k].slice(1).every(function(q){ return q==null||q===by[k][0]; }); })?'total':'loc';
    var odd=out.filter(function(r){ return /^#+$|^\d(\.\d+)?E\+\d+$/i.test(r[0]); }).length;
    var warn=[w<2?'칸이 나뉘지 않았습니다. 엑셀에서 표를 선택해 복사해 주십시오.':'', odd?'품번이 ###이나 1.2E+11처럼 복사된 줄이 '+odd+'개 있습니다. 엑셀에서 품번 칸을 넓히고 서식을 「텍스트」나 「숫자」로 바꾼 뒤 다시 복사해 주십시오.':'', miss?'품번이 없는 '+miss+'줄은 제외됩니다.':'', noq?'전산 수량이 없거나 숫자가 아닌 줄이 '+noq+'개 있습니다. 0개로 계산됩니다.':'', noloc?'위치가 없는 줄이 '+noloc+'개 있습니다.':'', dup?'품번과 위치가 똑같은 줄이 '+dup+'개 있습니다. 각각 따로 입력하게 됩니다.':'', out.length>stk.maxRows?'한 번에 '+n0(stk.maxRows)+'줄까지 등록할 수 있습니다.':''].filter(Boolean);
    v.innerHTML='<div class="kgot"><b>품번 '+n0(P.length)+'개</b><span>'+n0(out.length)+'줄</span>'+(d.fold?'<button class="btn sm ghost" id="skR">다시 붙여넣기</button><button class="btn sm ghost" id="skA">이어서 추가</button>':'')+'</div><div class="kmap">'+STK_COLS.map(function(c){ var o='<option value="-1">없음</option>'; for(var i=0;i<w;i++) o+='<option value="'+i+'"'+(m[c[0]]===i?' selected':'')+'>'+esc(g.head?(rows[0][i]||(i+1)+'번째 칸'):(i+1)+'번째 칸 ('+(rows[0][i]||'').slice(0,12)+')')+'</option>'; return '<label>'+c[1]+'<select class="inp" data-sm="'+c[0]+'">'+o+'</select></label>'; }).join('')+'</div>'+
      (multi.length?'<div style="margin-top:14px"><b>같은 품번이 여러 위치에 있습니다 ('+n0(multi.length)+'개). 전산 수량은 어느 쪽입니까?</b>'+
        [['loc','위치별 수량','각 줄의 수량을 더한 값이 그 품번의 전체 수량'],['total','품번 전체 수량','같은 품번의 모든 줄에 전체 수량이 똑같이 적혀 있음']].map(function(o){ return '<label class="kopt"><input type="radio" name="skM" value="'+o[0]+'"'+(d.mode===o[0]?' checked':'')+'><span>'+o[1]+'<small>'+o[2]+'</small></span></label>'; }).join('')+'</div>':'')+
      (warn.length?'<div class="kwait" style="line-height:1.7">'+warn.join('<br>')+'</div>':'')+
      '<div class="ksee"><table><thead><tr><th></th><th>품번</th><th>품명</th><th>위치</th><th class="r">전산 수량</th></tr></thead><tbody>'+out.slice(0,300).map(function(r,i){ return '<tr><td>'+(i+1)+'</td><td><b>'+esc(r[0])+'</b></td><td>'+esc(r[1])+'</td><td>'+(r[2]?esc(r[2]):'<i>없음</i>')+'</td><td class="r">'+(r[3]==null?'<i>없음</i>':n0(r[3]))+'</td></tr>'; }).join('')+'</tbody></table></div>'+
      '<p class="muted" style="margin:8px 0 14px">품번 '+n0(P.length)+'개, 위치 '+n0(out.length)+'곳'+(out.length>300?' 중 처음 300줄':'')+'</p><button class="btn full" id="skGo"'+(!out.length||m.sys<0||out.length>stk.maxRows?' disabled':'')+'>실사 시작</button>'+(m.sys<0?'<p class="muted" style="margin-top:8px">전산 수량 칸을 선택해 주십시오.</p>':'');
    v.querySelectorAll('[data-sm]').forEach(function(s){ s.onchange=function(){ m[s.dataset.sm]=Number(s.value); d.mode=null; view(); }; });
    v.querySelectorAll('[name=skM]').forEach(function(r){ r.onchange=function(){ d.mode=r.value; }; });
    if($('skR')){ $('skR').onclick=function(){ box(true); }; $('skA').onclick=function(){ box(true,true); }; }
    $('skGo').onclick=function(){ if(!d.title.trim()){ toast('제목을 입력해 주십시오.'); $('skT').focus(); return; }
      loading(true); call('startStock',token,{title:d.title.trim(),mode:multi.length?d.mode:'loc',rows:out}).then(function(r){ loading(false); if(!r.ok){ toast(r.message); return; } stkDraft=null; stkTab=stkNew()?'assign':'board'; stkA={who:{},from:'',to:'',s:'',f:'all'}; stkAF='all'; stkQ=''; stkStale(); toast(stkNew()?'실사를 시작했습니다. 담당을 지정해 주십시오.':'실사를 시작했습니다.'); stkLoad(true); }).catch(function(){ loading(false); toast('응답이 없습니다. 새로고침해서 실사가 시작되었는지 확인해 주십시오.'); }); };
  }
  view();
  function act(fn,id,after){ loading(true); call(fn,token,id).then(function(r){ loading(false); if(!r.ok){ toast(r.message); return; } after(r); }).catch(function(){ loading(false); toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); }
  function reload(){ stkStale(); stk.past=[]; stkLoad(true); }
  b.querySelectorAll('[data-kv]').forEach(function(x){ x.onclick=function(){ act('getStockResult',x.dataset.kv,function(r){ stkPast=r; stkPastId=x.dataset.kv; stkQ=''; stkAF='all'; stkMax=100; stkPastDraw(); window.scrollTo(0,0); }); }; });
  b.querySelectorAll('[data-ko]').forEach(function(x){ x.onclick=function(){ act('reopenStock',x.dataset.ko,reload); }; });
  b.querySelectorAll('[data-kd]').forEach(function(x){ x.onclick=function(){ var p=stk.past.filter(function(y){ return y.id===x.dataset.kd; })[0]; if(confirm('「'+p.title+'」 결과를 삭제하시겠습니까? 되돌릴 수 없습니다.')) act('deleteStock',p.id,reload); }; });
}
function stkPastDraw(){
  if(!stkPast||!$('stkBody')) return;
  var G=stkGroups(stkPast.items,stkPast.cur), s=stkStats(G), foc=document.activeElement&&document.activeElement.id==='stkQ';
  $('stkBody').innerHTML='<a href="#stock" id="stkBack" class="back">‹ 목록</a><div class="card kprog" style="margin-top:10px"><div class="kt"><b>'+esc(stkPast.cur.title)+'</b><span>'+n0(s.done)+' / '+n0(s.all)+' 품번</span></div><div class="muted" style="margin-top:4px">'+esc(stkPast.cur.start)+' ~ '+esc(stkPast.cur.end)+'</div></div>'+stkBoard(G,s,true);
  $('stkBack').onclick=function(e){ e.preventDefault(); e.stopPropagation(); stkPast=null; stkQ=''; stkAF='all'; stkDraw(); };
  stkBoardBind(G,s,stkPast.cur,true); if(foc) $('stkQ').focus();
}

/* ---------- 엑셀(.xlsx) 만들기 ---------- */
function stkExport(G,s,cur){
  var res=function(g){ return g.st==='실사중'?'실사 중':g.st==='재확인'?'재확인':STK_RES[g.res][1]; };
  var A=[['품번','품명','위치 수','전산 수량','실사 수량','차이','결과','실사자','실사 시각','메모','이전 수량','이전 실사자']], B=[['품번','품명','위치','전산 수량','실사 수량','차이','실사자','담당','입력 횟수']];
  G.forEach(function(g){ A.push([g.p,g.nm,g.rows.length,g.sys,g.qty,g.diff,res(g),g.who,g.at,g.memo,g.prev,g.prevWho]);
    g.rows.forEach(function(r){ var q=r.st==='완료'?r.qty:null; B.push([g.p,g.nm,r.loc,cur.mode==='loc'?r.sys:null,q,cur.mode==='loc'&&q!=null?r6(q-(r.sys||0)):null,r.who,r.asgWho||'',r.tries||null]); }); });
  var C=[['항목','값'],['실사 제목',cur.title],['시작',cur.start],['종료',cur.end||'진행 중'],['전체 품번',s.all],['실사 완료',s.done],['일치',s.ok],['위치 차이',s.loc],['차이',s.diff],['미실사',s.todo],['품목 일치율(%)',s.rate==null?null:Math.round(s.rate*100)/100]];
  // KPI 엑셀 [재고실사] 시트와 칸 순서가 같음: 그대로 복사해 값만 붙여넣기
  var day=String(cur.end||cur.start).slice(0,10), mon=+day.slice(5,7), ppl={}; G.forEach(function(g){ if(g.done) g.rows.forEach(function(r){ if(r.who) ppl[r.who]=1; }); });
  var K=[['월','실사일','참여 인원','실사 품번','일치 품번'],[mon,{date:day},Object.keys(ppl).length+'명',s.done,s.ok+s.loc]], F=[['번호','월','품번','위치','전산','실물','차이','원인(메모)']];
  G.filter(function(g){ return g.done&&g.res==='diff'; }).forEach(function(g,i){ F.push([i+1,mon,g.p,g.rows.map(function(r){ return r.loc; }).join(', '),g.sys,g.qty,g.diff,g.memo]); });
  var url=URL.createObjectURL(makeXlsx([['요약',C,[20,34]],['품번별 결과',A,[20,28,9,11,11,10,11,11,17,28,11,12]],['위치별 수량',B,[20,28,16,11,11,10,11,11,10]],['KPI 월별',K,[8,13,11,11,11]],['KPI 불일치',F,[8,8,20,24,10,10,10,30]]])), a=document.createElement('a');
  a.href=url; a.download=cur.title.replace(/[\\\/:*?"<>|]/g,' ')+'_결과.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); },4000);
}
function makeXlsx(sheets){
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS='http://schemas.openxmlformats.org/', R=NS+'officeDocument/2006/relationships';
  var x=function(v){ return esc(String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')); }, col=function(i){ return String.fromCharCode(65+i); };
  var f=[['[Content_Types].xml',X+'<Types xmlns="'+NS+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map(function(s,i){ return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('')+'</Types>'],
    ['_rels/.rels',X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml',X+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheets>'+sheets.map(function(s,i){ return '<sheet name="'+x(s[0])+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'; }).join('')+'</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels',X+'<Relationships xmlns="'+NS+'package/2006/relationships">'+sheets.map(function(s,i){ return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'; }).join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+R+'/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml',X+'<styleSheet xmlns="'+NS+'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B1F28"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" numFmtId="14" applyNumberFormat="1"/><xf xfId="0" numFmtId="49" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']];
  sheets.forEach(function(s,i){ f.push(['xl/worksheets/sheet'+(i+1)+'.xml',X+'<worksheet xmlns="'+NS+'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+s[2].map(function(w,c){ return '<col min="'+(c+1)+'" max="'+(c+1)+'" width="'+w+'"'+(s[3]&&s[3][c]?' style="'+s[3][c]+'"':'')+' customWidth="1"/>'; }).join('')+'</cols><sheetData>'+
    s[1].map(function(r,ri){ return '<row r="'+(ri+1)+'">'+r.map(function(v,c){ var ref=col(c)+(ri+1); return v==null||v===''?'':v.date?'<c r="'+ref+'" s="3"><v>'+Math.round((Date.UTC(+v.date.slice(0,4),+v.date.slice(5,7)-1,+v.date.slice(8,10))-Date.UTC(1899,11,30))/864e5)+'</v></c>':typeof v==='number'?'<c r="'+ref+'" s="'+(v%1?0:2)+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"'+(ri?'':' s="1"')+'><is><t xml:space="preserve">'+x(v)+'</t></is></c>'; }).join('')+'</row>'; }).join('')+'</sheetData>'+(s[1][0].length>2?'<autoFilter ref="A1:'+col(s[1][0].length-1)+s[1].length+'"/>':'')+'</worksheet>']); });
  return new Blob([zipStore(f)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
/* 압축 없이 묶는 zip */
function zipStore(files){
  var T=[], enc=new TextEncoder(), parts=[], cen=[], off=0;
  for(var n=0;n<256;n++){ var c=n; for(var k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; T[n]=c>>>0; }
  function hd(a){ var b=[]; a.forEach(function(p){ for(var i=0;i<p[1];i++) b.push((p[0]>>>(8*i))&255); }); return new Uint8Array(b); }
  files.forEach(function(f){ var nm=enc.encode(f[0]), d=typeof f[1]==='string'?enc.encode(f[1]):f[1], z=f[2], crc=0xFFFFFFFF; if(z) crc=z.c; else { for(var i=0;i<d.length;i++) crc=T[(crc^d[i])&255]^(crc>>>8); crc=(crc^0xFFFFFFFF)>>>0; }   // z: 이미 압축된 원본 조각 {m:방식,c:검사값,u:원래 크기}
    var com=[[20,2],[0x800,2],[z?z.m:0,2],[0,2],[0x21,2],[crc,4],[d.length,4],[z?z.u:d.length,4],[nm.length,2],[0,2]];
    parts.push(hd([[0x04034b50,4]].concat(com)),nm,d); cen.push(hd([[0x02014b50,4],[20,2]].concat(com,[[0,2],[0,2],[0,2],[0,4],[off,4]])),nm); off+=30+nm.length+d.length; });
  var cs=cen.reduce(function(a,b){ return a+b.length; },0); parts=parts.concat(cen,[hd([[0x06054b50,4],[0,2],[0,2],[files.length,2],[files.length,2],[cs,4],[off,4],[0,2]])]);
  var o=new Uint8Array(parts.reduce(function(a,b){ return a+b.length; },0)), p=0; parts.forEach(function(b){ o.set(b,p); p+=b.length; }); return o;
}

/* 묶기만 한 zip(zipStore 결과)을 압축해 작게. 압축을 못 하는 브라우저에서는 그대로 */
function zipPack(blob){
  if(typeof CompressionStream==='undefined') return Promise.resolve(blob);
  return blob.arrayBuffer().then(function(ab){ var u=new Uint8Array(ab), v=new DataView(ab), p=0, L=[], td=new TextDecoder(); while(p+30<u.length&&v.getUint32(p,true)===0x04034b50){ var n=v.getUint16(p+26,true), z=v.getUint32(p+18,true), a=p+30+n; L.push([td.decode(u.subarray(p+30,a)),u.subarray(a,a+z),v.getUint32(p+14,true)]); p=a+z; }
    return Promise.all(L.map(function(f){ return new Response(new Blob([f[1]]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function(d){ return [f[0],new Uint8Array(d),{m:8,c:f[2],u:f[1].length}]; }); })); })
  .then(function(L){ return new Blob([zipStore(L)],{type:blob.type}); }).catch(function(){ return blob; });
}

/* =====================================================================
   자재 찾기: 품번별 사진. 재고실사 입력 창과 함께 씀
   · 찍은 사진은 휴대폰에 먼저 보관하고 뒤에서 전송 (인터넷이 끊겨도 사라지지 않음)
   ===================================================================== */
var parts=null, partBy={}, ptQ='', ptF='all', ptMax=60, ptTh={}, ptFull={}, ptWait=[], ptMem=[], ptSending=false, ptBusy=null, ptCur=null;
function ptDb(fn,name){ return new Promise(function(res,rej){ var o=indexedDB.open(name||(window.SAMPLE?SAMPLE.db:'fuelcell_parts'),1); o.onupgradeneeded=function(){ o.result.createObjectStore('q',{keyPath:'cid'}); }; o.onerror=function(){ rej(o.error); };
  o.onsuccess=function(){ var t=o.result.transaction('q','readwrite'), r=fn(t.objectStore('q')); t.oncomplete=function(){ o.result.close(); res(r&&r.result); }; t.onerror=t.onabort=function(){ o.result.close(); rej(t.error); }; }; }); }
function ptQueue(){ return ptDb(function(s){ return s.getAll(); }).catch(function(){ return []; }).then(function(l){ return l.concat(ptMem).filter(function(x){ return D&&x.user===D.user.name; }); }); }
function ptLoad(){
  if(!can('parts')) return Promise.resolve(); if(ptBusy) return ptBusy;
  ptBusy=call('getParts',token,parts?parts.ver:'').then(function(r){ ptBusy=null; if(!D||!r.ok) return; if(r.same) return; parts=r; partBy={}; r.items.forEach(function(x){ partBy['k'+x.p]=x; }); ptRedraw(); }).catch(function(e){ ptBusy=null; throw e; });
  return ptBusy;
}
function ptRedraw(){ if(ptCur&&ptCur.el.isConnected) ptCur.draw(); if(document.querySelector('.modal')) return; if(route==='parts') ptList(); else if(route==='stock'&&!stkPast) stkDraw(); }
function ptPics(p){ var x=partBy['k'+p]; return (x?x.ph:[]).concat(ptWait.filter(function(w){ return w.p===p; }).map(function(w){ return {wait:true,i:w.cid,w:w.user,a:'',me:true}; })); }
/* 목록의 작은 사진: 자리만 먼저 그리고 보이는 것만 받아서 채움 */
function ptThumb(p){ var x=ptPics(p)[0]; return '<span class="pt-t'+(x?' on':'')+'"'+(x?' data-th="'+esc(x.i)+'"':'')+'>'+(x&&ptTh[x.i]?'<img src="'+ptTh[x.i]+'" alt="">':ICON.image)+(x?ICON.zoom:'')+'</span>'; }
function ptFillTh(){
  var need=[]; document.querySelectorAll('[data-th]').forEach(function(e){ var i=e.dataset.th; if(!(i in ptTh)&&need.indexOf(i)<0) need.push(i); });
  if(!need.length||!D) return; need=need.slice(0,40); need.forEach(function(i){ ptTh[i]=''; });
  call('getPartThumbs',token,need).then(function(r){ if(!r.ok) return; for(var i in r.th) ptTh[i]=r.th[i];
    document.querySelectorAll('[data-th]').forEach(function(e){ var t=ptTh[e.dataset.th]; if(t&&!e.querySelector('img')) e.innerHTML='<img src="'+t+'" alt="">'+ICON.zoom; }); ptFillTh(); })
    .catch(function(){ need.forEach(function(i){ delete ptTh[i]; }); });
}
function ptPhoto(i){ if(!ptFull[i]) ptFull[i]=call('getPartPhoto',token,i).then(function(r){ if(!r.ok) throw new Error(r.message); return 'data:image/jpeg;base64,'+r.data; }).catch(function(e){ delete ptFull[i]; throw e; }); return ptFull[i]; }
/* 찍은 사진 보관 → 전송 */
function ptAdd(p,f){
  return loadImg(f).then(function(L){ var side=200, q=0.6, th; do{ th=drawTo(L.im,side,q).c.toDataURL('image/jpeg',q); side-=30; q-=0.05; } while(th.length>8000&&side>=80);
    return canvasBlob(drawTo(L.im,1024,0.7)).then(function(b){ URL.revokeObjectURL(L.u); return blobB64(b); }).then(function(d){
      var x={cid:newCid(),p:p,user:D.user.name,data:d,thumb:th};
      ptTh[x.cid]=th; ptFull[x.cid]=Promise.resolve('data:image/jpeg;base64,'+d); ptWait.push({cid:x.cid,p:p,user:x.user});
      return ptDb(function(s){ s.put(x); }).catch(function(){ ptMem.push(x); }).then(function(){ ptFlush(); }); }); });
}
function ptFlush(){
  if(ptSending||!D||!token||!can('parts')) return; ptSending=true; var mine=token;
  ptQueue().then(function(l){
    ptWait=l.map(function(x){ if(!ptTh[x.cid]) ptTh[x.cid]=x.thumb; if(!ptFull[x.cid]) ptFull[x.cid]=Promise.resolve('data:image/jpeg;base64,'+x.data); return {cid:x.cid,p:x.p,user:x.user}; });
    var x=l[0]; if(!x){ ptSending=false; return; }
    return call('addPartPhoto',token,{p:x.p,data:x.data,thumb:x.thumb,cid:x.cid}).then(function(r){
      if(token!==mine||r.expired||(!r.ok&&/서버 오류/.test(r.message||''))){ ptSending=false; return; }
      ptMem=ptMem.filter(function(y){ return y.cid!==x.cid; });
      return ptDb(function(s){ s.delete(x.cid); }).catch(function(){}).then(function(){
        ptWait=ptWait.filter(function(y){ return y.cid!==x.cid; });
        if(!r.ok) toast('품번 '+x.p+' 사진: '+r.message);
        else if(r.photo){ ptTh[r.photo.i]=x.thumb; ptFull[r.photo.i]=ptFull[x.cid]; var g=partBy['k'+x.p]; if(g&&!g.ph.some(function(y){ return y.i===r.photo.i; })) g.ph.push(r.photo); }
        ptSending=false; ptRedraw(); ptFlush(); }); });
  }).catch(function(){ ptSending=false; });
}
window.addEventListener('online',function(){ ptFlush(); });
/* 사진 칸 (실사 입력 창·자재 상세 공용). big: 자재 상세 */
function ptBox(el,p,big){
  var mob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent), busy=false, max=parts?parts.max:3;
  var pick=function(t,cap,cls){ return '<label class="btn sm '+(cls==null?'ghost':cls)+'"><input type="file" accept="image/*"'+(cap?' capture="environment"':'')+' hidden>'+t+'</label>'; };
  function draw(){
    var L=ptPics(p), adm=stkAdmin();
    el.innerHTML=(L.length?'<div class="pt-g">'+L.map(function(x){ return '<figure><div class="pt-ph" data-pf="'+esc(x.i)+'">'+(ptTh[x.i]?'<img src="'+ptTh[x.i]+'" alt="자재 사진">':'불러오는 중…')+'</div><figcaption>'+(x.wait?'<span class="kst run">전송 대기</span>':x.ok?'<span class="kst G">확인됨</span>':'<span class="kst Y">확인 전</span>')+'<small>'+esc(x.w)+(x.a?' · '+esc(x.a):'')+'</small></figcaption>'+
        (!x.wait&&((big&&adm)||(x.me&&!x.ok))?'<div class="pt-a">'+(big&&adm&&!x.ok?'<button type="button" class="btn sm" data-pk="'+esc(x.i)+'">맞는 사진으로 확인</button>':'')+'<button type="button" class="btn sm ghost danger" data-pd="'+esc(x.i)+'">'+(big?'삭제':'사진 삭제')+'</button></div>':'')+'</figure>'; }).join('')+'</div>'+(big?'':'<p class="kinfo">사진과 같은 자재인지 확인한 뒤 수량을 입력합니다.</p>')
      :'<div class="pt-no">'+ICON.image+'<p><b>등록된 사진이 없습니다.</b>'+(big?'':'<br>자재와 품번 라벨이 함께 보이게 찍어 주십시오.')+'</p></div>')+
      (busy?'<p class="kinfo">사진 준비 중…</p>':L.length<max&&(big||!L.length)?'<div class="pt-b">'+(mob?pick('사진 촬영',true,L.length?'ghost':''):'')+(big||!mob?pick(mob?'앨범에서 선택':'사진 선택',false,L.length||mob?'ghost':''):'')+'</div>':'');
    el.querySelectorAll('input').forEach(function(i){ i.onchange=function(){ var f=i.files[0]; if(!f) return; busy=true; draw(); ptAdd(p,f).catch(function(){ toast('열 수 없는 사진입니다. 다른 사진을 선택해 주십시오.'); }).then(function(){ busy=false; if(el.isConnected) draw(); }); }; });
    el.querySelectorAll('[data-pf]').forEach(function(b){ ptPhoto(b.dataset.pf).then(function(u){ b.innerHTML='<img src="'+u+'" alt="자재 사진">'; }).catch(function(){ if(!b.querySelector('img')) b.textContent='사진을 불러오지 못했습니다.'; }); });
    var act=function(fn,i,msg,ap){ loading(true); call(fn,token,i).then(function(r){ loading(false); toast(r.ok?msg:r.message); if(r.ok){ var g=partBy['k'+p]; if(g) g.ph=ap(g.ph); if(el.isConnected) draw(); } }).catch(function(){ loading(false); toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); };
    el.querySelectorAll('[data-pk]').forEach(function(b){ b.onclick=function(){ act('okPartPhoto',b.dataset.pk,'확인했습니다.',function(l){ l.forEach(function(x){ if(x.i===b.dataset.pk) x.ok=true; }); return l; }); }; });
    el.querySelectorAll('[data-pd]').forEach(function(b){ b.onclick=function(){ if(confirm('이 사진을 삭제하시겠습니까?')) act('deletePartPhoto',b.dataset.pd,'삭제했습니다.',function(l){ return l.filter(function(x){ return x.i!==b.dataset.pd; }); }); }; });
  }
  draw(); ptCur={el:el,draw:function(){ if(!busy) draw(); }}; return {busy:function(){ return busy; }};
}
function renderParts(){
  if(parts) ptList(); else $('main').innerHTML='<div class="page-h"><h1>자재 찾기</h1></div><div class="card empty">불러오는 중…</div>';
  ptFlush(); ptLoad().catch(function(){ if(route!=='parts') return; if(parts) toast('인터넷 연결을 확인해 주십시오.'); else $('main').innerHTML='<div class="page-h"><h1>자재 찾기</h1></div><div class="card empty">불러오지 못했습니다. 인터넷 연결을 확인해 주십시오.</div>'; });
}
function ptList(){
  if(!parts) return; var all=parts.items, has=function(x){ return ptPics(x.p).length>0; }, un=function(x){ return x.ph.some(function(y){ return !y.ok; }); }, act=document.activeElement, foc=act&&act.id==='ptQ', pos=foc?act.selectionStart:0;
  if(!all.length){ $('main').innerHTML='<div class="page-h"><h1>자재 찾기</h1></div><div class="card empty">등록된 자재가 없습니다. 재고실사를 시작하면 품번이 자동으로 등록됩니다.</div>'; return; }
  var F=[['all','전체',all.length],['has','사진 있음',all.filter(has).length],['no','사진 없음',0]]; F[2][2]=F[0][2]-F[1][2]; if(stkAdmin()) F.push(['un','확인 전',all.filter(un).length]);
  $('main').innerHTML='<div class="page-h"><h1>자재 찾기</h1></div>'+(ptWait.length?'<div class="kwait" style="margin:0 0 12px">사진 '+ptWait.length+'장 전송 대기 · 휴대폰에 보관 중이며 연결되면 자동으로 전송됩니다.</div>':'')+'<div class="org-tools"><input id="ptQ" type="search" placeholder="품번, 품명, 위치 검색" value="'+esc(ptQ)+'"></div><div class="filters">'+F.map(function(f){ return '<button data-pt="'+f[0]+'" class="'+(ptF===f[0]?'on':'')+'">'+f[1]+' '+n0(f[2])+'</button>'; }).join('')+'</div><div id="ptL"></div>';
  document.querySelectorAll('[data-pt]').forEach(function(b){ b.onclick=function(){ ptF=b.dataset.pt; ptMax=60; ptList(); }; });
  var list=function(){
    var q=ptQ.toLowerCase(), L=all.filter(function(x){ return (ptF==='all'||(ptF==='un'?un(x):has(x)===(ptF==='has')))&&(!q||(x.p+' '+x.nm+' '+x.loc).toLowerCase().indexOf(q)>=0); }).sort(function(a,b){ return cmpKo(a.p,b.p); });
    $('ptL').innerHTML=!L.length?'<div class="card empty">해당하는 자재가 없습니다.</div>':'<div class="klist">'+L.slice(0,ptMax).map(function(x){ return '<button class="kit" data-pp="'+esc(x.p)+'">'+ptThumb(x.p)+'<span class="ki"><b>'+esc(x.p)+'</b><small>'+esc(x.nm||'-')+'</small><span class="kloc">'+(x.loc?x.loc.split(', '):['위치 없음']).slice(0,4).map(function(l){ return '<i>'+esc(l)+'</i>'; }).join('')+'</span></span></button>'; }).join('')+'</div>'+(L.length>ptMax?'<button class="btn ghost kmore" id="ptMore">더 보기 ('+n0(L.length-ptMax)+')</button>':'');
    document.querySelectorAll('[data-pp]').forEach(function(b){ b.onclick=function(){ ptOpen(partBy['k'+b.dataset.pp]); }; });
    if($('ptMore')) $('ptMore').onclick=function(){ ptMax+=100; list(); }; ptFillTh();
  };
  list(); $('ptQ').oninput=function(){ ptQ=this.value.trim(); ptMax=60; list(); }; if(foc){ $('ptQ').focus(); try{ $('ptQ').setSelectionRange(pos,pos); }catch(e){} }
}
function ptOpen(x){
  var m=modal('<h2>'+esc(x.p)+'</h2><p class="muted" style="margin:4px 0 0;font-size:15px">'+esc(x.nm||'')+'</p><div class="kloc" style="margin:10px 0 14px">'+(x.loc?x.loc.split(', '):['위치 없음']).map(function(l){ return '<i>'+esc(l)+'</i>'; }).join('')+'</div><div id="ptB"></div><div class="acts"><button class="btn ghost" id="ptX">닫기</button></div>',{locked:true,nofocus:true});
  ptBox($('ptB'),x.p,true); $('ptX').onclick=function(){ m.close(); if(route==='parts') ptList(); else if(route==='stock'&&!stkPast) stkDraw(); };
}

/* =====================================================================
   현장 등록 (현장 앱): 잠재위험·3정5S·오불출 등록 → 조치 완료 등록
   · 작성자와 날짜는 로그인 정보로 서버가 기록
   · 사진은 휴대폰에서 줄여서 보냄 (긴 쪽 1600px)
   ===================================================================== */
var hz=null, hzF='open', hzOpen=null, hzRe=null, hzMax=40, hzT='H', hzDraft={}, hzPhotoCache={};
var HZ_TABS=[['open','조치 필요'],['done','조치 완료'],['all','전체']];
var HZN={H:'잠재위험',S:'3정5S',M:'오불출·납입이상'};
/* 종류마다 다른 말. t~v 는 KPI 엑셀 양식의 제목과 칸 이름 */
var HZX={
  H:{t:'잠재위험 발굴·조치',u:'발굴 ',b:['조치 전','조치 후'],c:['위험 내용 · 원인','조치 내용 · 결과'],w:'위험: ',
    pic:'사진',area:'공정',kind:'분류',issue:'무엇이 문제인가',ie:'예: 3번 랙 앞 바닥에 기름이 흘러 있음',why:'왜 위험한가',we:'예: 지게차와 작업자가 미끄러질 수 있음',act:'어떻게 조치했는가',ae:'예: 기름 제거 후 미끄럼 방지 테이프 부착',ap:'조치 후 사진'},
  S:{t:'3정5S 활동',u:'등록 ',b:['활동 전','활동 후'],c:['문제점 · 원인','활동 내용 · 결과'],w:'원인: ',r:['해당 항목','유지 관리 방법'],v:function(x){ return [x.kind,x.keep]; },
    pic:'활동 전 사진',area:'장소',kind:'해당 항목',issue:'무엇이 문제인가',ie:'예: 공구함에 공구가 섞여 있어 찾는 데 시간이 걸림',why:'원인 (선택)',we:'예: 공구마다 정해진 자리가 없음',act:'어떻게 바꾸었는가',ae:'예: 공구 모양대로 자리를 만들고 번호를 붙임',ap:'조치 후 사진'},
  M:{t:'오불출·납입이상',u:'발생 ',b:['발생 상태','대책 적용 후'],c:['발생 내용 · 원인','즉시 조치 · 재발 방지 대책'],w:'원인: ',r:['품번 / 수량','통보처 / 통보일'],v:function(x){ return [x.part+' / '+x.qty+'개',x.noti]; },
    pic:'발생 사진',area:'장소',kind:'구분',issue:'무슨 일이 있었는가',ie:'예: 비슷한 품번을 잘못 불출함',why:'원인 (모르면 나중에 입력)',we:'예: 끝자리만 다른 품번이 나란히 있음',act:'즉시 조치와 재발 방지 대책',ae:'예: 바른 자재로 교체함. 라벨에 색 띠를 붙이고 자리를 떨어뜨림',ap:'대책 적용 후 사진'}};
function hzTs(M){ return ['H','S','M'].filter(function(t){ return M[t]; }); }
/* 이번 달 진행 상황 칸 (현장 앱: 종류 고르기를 겸함, 팀 앱 홈: 바로가기) */
function monLeft(ym){ var d=new Date(); if(ymd(d).slice(0,7)!==ym) return ''; var n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate(); return n?n+'일 남음':'오늘 마감'; }
function monHtml(M,on){
  return hzTs(M).map(function(t){ var x=M[t], T=x.target, lim=t==='M', n=lim?x.done+x.open:x.done, ok=T!=null&&(lim?n<=T:n>=T), need=T==null?'':lim?(ok?'목표 이내':'목표보다 '+(n-T)+'건 많음'):ok?'목표 달성':(T-n)+'건 더 필요', cls=(ok?' ok':lim&&T!=null?' bad':'')+(lim?' lim':'');
    var a='<b>'+HZN[t]+'</b><span class="mp-v"><strong>'+n+'</strong>'+(T==null?'건':lim?'건 / '+T+'건 이하':' / '+T+'건')+'</span>'+(T?'<span class="mp-b"><i style="width:'+Math.min(100,Math.round(n/T*100))+'%"></i></span>':'')+'<small>'+[need,x.open?'조치 중 '+x.open+'건':''].filter(Boolean).map(function(q){ return '<span>'+q+'</span>'; }).join('')+'</small>';
    return on?'<button type="button" class="mp'+cls+(on===t?' on':'')+'" data-ht="'+t+'" aria-pressed="'+(on===t)+'">'+a+'</button>':'<a class="mp'+cls+'" href="work.html#hazard">'+a+'</a>'; }).join(''); }
function hzChip(x){ return x.wait?'<span class="kst N">등록 중</span>':x.done?'<span class="kst G">조치 완료</span>':'<span class="kst R">조치 필요</span>'; }
function hzImg(t,alt){ return t?'<img src="'+t+'" alt="'+esc(alt)+'" loading="lazy">':'<span class="hz-no">'+ICON.image+'</span>'; }
function renderHazard(){
  if(hzOpen) return hzDetail(hzOpen);
  if(hz) hzList(); else $('main').innerHTML='<div class="page-h"><h1>현장 등록</h1></div><div class="card empty">불러오는 중…</div>';
  hzLoad();
}
function hzLoad(){
  return call('getHazards',token).then(function(r){ if(!D) return;
    if(!r.ok){ toast(r.message); return; }
    hz=r; if(r.month) D.month=r.month; bgMerge('hazard'); D.hazard={open:r.items.filter(function(x){ return !x.done; }).length}; if(route==='hazard'&&!hzOpen) hzList();
  }).catch(function(){ if(route!=='hazard'||hzOpen) return; if(!hz) $('main').innerHTML='<div class="page-h"><h1>현장 등록</h1></div><div class="card empty">불러오지 못했습니다. 인터넷 연결을 확인해 주십시오.</div>'; else toast('인터넷 연결을 확인해 주십시오.'); });
}
function hzList(){
  if(!hz.month) hzT='H';   // 서버가 아직 예전 버전일 때
  var all=hz.items.filter(function(x){ return (x.type||'H')===hzT; }), open=all.filter(function(x){ return !x.done; });
  var n={open:open.length,done:all.length-open.length,all:all.length}, L=hzF==='all'?all:hzF==='open'?open:all.filter(function(x){ return x.done; });
  var h='<div class="page-h"><h1>현장 등록</h1></div>'+(hz.month?'<div class="mp-h"><b>'+(+hz.month.ym.slice(5))+'월 진행 상황</b><span>'+monLeft(hz.month.ym)+'</span></div><div class="mps">'+monHtml(hz.month,hzT)+'</div>':'')+
    '<div class="filters">'+HZ_TABS.map(function(f){ return '<button data-hf="'+f[0]+'" class="'+(hzF===f[0]?'on':'')+'">'+f[1]+' '+n[f[0]]+'</button>'; }).join('')+(can('users')&&all.length?'<button id="hzX">엑셀 내려받기</button>':'')+(can('report')&&all.length?'<button id="hzK">KPI 엑셀 채우기</button>':'')+'</div>';
  if(!L.length) h+='<div class="card empty">'+(hzF==='open'?'조치가 필요한 '+HZN[hzT]+' 건이 없습니다.':'등록된 '+HZN[hzT]+' 건이 없습니다.')+'</div>';
  else h+='<div class="hz-l">'+L.slice(0,hzMax).map(function(x){ return '<button class="hz-i" data-hz="'+esc(x.id)+'"><span class="hz-p">'+hzImg(x.pics[0],'발굴 사진')+(x.done?hzImg(x.dpics[0],'조치 사진'):'')+'</span><span class="hz-b"><span class="hz-m">'+hzChip(x)+'<i>'+esc(x.area)+'</i><i>'+esc(x.kind)+'</i></span><b>'+esc(x.issue)+'</b><small>'+(x.part?esc(x.part)+' · ':'')+esc(x.who)+' · '+esc(x.at.slice(0,10))+'</small></span></button>'; }).join('')+'</div>'+(L.length>hzMax?'<button class="btn ghost kmore" id="hzMore">더 보기 ('+(L.length-hzMax)+')</button>':'');
  h+='<button class="btn fab" id="hzNew">'+HZN[hzT]+' 등록</button>';
  $('main').innerHTML=h;
  document.querySelectorAll('[data-ht]').forEach(function(b){ b.onclick=function(){ hzT=b.dataset.ht; hzMax=40; hzList(); }; });
  document.querySelectorAll('[data-hf]').forEach(function(b){ b.onclick=function(){ hzF=b.dataset.hf; hzMax=40; hzList(); }; });
  document.querySelectorAll('[data-hz]').forEach(function(b){ b.onclick=function(){ hzOpen=b.dataset.hz; hzDetail(hzOpen); window.scrollTo(0,0); }; });
  if($('hzMore')) $('hzMore').onclick=function(){ hzMax+=60; hzList(); };
  if($('hzX')) $('hzX').onclick=hzExport;
  if($('hzK')) $('hzK').onclick=kfForm;
  $('hzNew').onclick=hzForm;
}
function hzDetail(id){
  var x=hz&&hz.items.filter(function(y){ return y.id===id; })[0];
  var draw=function(x,full){
    var pics=function(k,n,th){ var h=''; for(var i=0;i<n;i++) h+='<button class="hz-ph" data-hp="'+k+'" data-hi="'+i+'">'+hzImg(th[i],'사진 '+(i+1))+'</button>'; return '<div class="hz-g">'+h+'</div>'; };
    var row=function(l,v){ return '<div class="hz-r"><span>'+l+'</span><p class="esc-nl">'+esc(v)+'</p></div>'; };
    var h='<div class="page-h"><a href="#hazard" id="hzBack" class="back">‹ 목록</a></div><div class="card hz-d"><div class="hz-m">'+hzChip(x)+(x.type&&x.type!=='H'&&x.type!=='M'?'<i>3정5S</i>':'')+'<i>'+esc(x.area)+'</i><i>'+esc(x.kind)+'</i><em>No.'+esc(x.id)+'</em></div>'+
      pics(0,x.n,x.pics)+(x.part?row('품번 / 수량',x.part+' / '+x.qty+'개'):'')+row(x.type==='M'?'발생 내용':'문제',x.issue)+(x.why?row(x.type==='S'||x.type==='M'?'원인':'위험한 이유',x.why):'')+row('작성자',x.who)+row('작성일',x.at)+'</div>';
    if(x.done) h+='<div class="card hz-d"><h2>조치 결과</h2>'+pics(1,x.dn,x.dpics)+row(x.type==='S'?'활동 내용':x.type==='M'?'조치와 대책':'조치 내용',x.action)+(x.keep?row('유지 관리',x.keep):'')+(x.noti?row('통보처',x.noti):'')+row('조치자',x.dwho)+row('완료일',x.dat)+'</div>';
    else if(!x.wait) h+='<button class="btn full" id="hzDone">조치 완료 등록</button>';
    if((x.canReopen||x.canDel)&&!x.wait) h+='<div class="hz-a">'+(x.canReopen?'<button class="btn sm ghost" id="hzRe">완료 취소</button>':'')+(x.canDel?'<button class="btn sm ghost danger" id="hzDel">삭제</button>':'')+'</div>';
    $('main').innerHTML=h;
    $('hzBack').onclick=function(e){ e.preventDefault(); e.stopPropagation(); hzOpen=null; renderHazard(); window.scrollTo(0,0); };
    if($('hzDone')) $('hzDone').onclick=function(){ hzDoneForm(x); };
    var act=function(fn,msg,q){ if(!confirm(q)) return; loading(true); call(fn,token,x.id).then(function(r){ loading(false); if(!r.ok){ toast(r.message); return; } toast(msg); if(fn==='deleteHazard') hzOpen=null; hz=null; renderHazard(); }).catch(function(){ loading(false); toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); };
    if($('hzRe')) $('hzRe').onclick=function(){ act('reopenHazard','조치 필요로 되돌렸습니다.','조치 완료를 취소하시겠습니까? 조치 내용과 조치 사진이 지워집니다.'); };
    if($('hzDel')) $('hzDel').onclick=function(){ act('deleteHazard','삭제했습니다.','이 '+HZN[x.type||'H']+' 건을 삭제하시겠습니까?'); };
    document.querySelectorAll('[data-hp]').forEach(function(b){ b.onclick=function(){ if(x.wait){ toast('등록이 끝나면 크게 볼 수 있습니다.'); return; } hzView(x,+b.dataset.hp,+b.dataset.hi); }; });
    if(full&&route==='hazard') document.querySelectorAll('[data-hp]').forEach(function(b){ hzPhoto(x.id,+b.dataset.hp,+b.dataset.hi).then(function(u){ var im=b.querySelector('img'); if(im) im.src=u; else b.innerHTML='<img src="'+u+'" alt="사진">'; }).catch(function(){}); });
  };
  if(x) draw(x,false); else $('main').innerHTML='<div class="card empty" style="margin-top:20px">불러오는 중…</div>'; if(x&&x.wait) return;
  call('getHazard',token,id).then(function(r){ if(route!=='hazard'||hzOpen!==id) return; var w=hz&&hz.items.filter(function(y){ return y.id===id; })[0]; if(w&&w.wait) return; if(!r.ok){ toast(r.message); hzOpen=null; hz=null; renderHazard(); return; } draw(r.item,true); })
    .catch(function(){ if(route==='hazard'&&hzOpen===id) toast('인터넷 연결을 확인해 주십시오.'); });
}
function hzPhoto(id,after,i){ var k=token+id+'_'+after+'_'+i; if(!hzPhotoCache[k]) hzPhotoCache[k]=call('getHazardPhoto',token,id,after,i).then(function(r){ if(!r.ok) throw new Error(r.message); return 'data:image/jpeg;base64,'+r.data; }).catch(function(e){ delete hzPhotoCache[k]; throw e; }); return hzPhotoCache[k]; }
function hzView(x,after,i){
  var m=modal('<h2>'+(after?'조치 사진':'발굴 사진')+' '+(i+1)+'</h2><div class="hz-v">불러오는 중…</div><div class="acts"><button class="btn ghost" data-close>닫기</button></div>');
  hzPhoto(x.id,after,i).then(function(u){ m.el.querySelector('.hz-v').innerHTML='<img src="'+u+'" alt="사진">'; }).catch(function(){ m.el.querySelector('.hz-v').textContent='사진을 불러오지 못했습니다.'; });
}
/* ---------- 사진 고르기 (등록·조치 공용) ---------- */
function hzPrep(f){ return loadImg(f).then(function(L){
  var side=240, q=0.6, th; do{ th=drawTo(L.im,side,q).c.toDataURL('image/jpeg',q); side-=40; q-=0.05; } while(th.length>11000&&side>=80);
  return canvasBlob(drawTo(L.im,1600,0.8)).then(function(b){ URL.revokeObjectURL(L.u); return blobB64(b); }).then(function(d){ return {data:d,thumb:th.length<=11000?th:''}; }); }); }
function hzPicker(el,pics,max){
  var mob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent), busy=0;
  function draw(){
    el.innerHTML=(pics.length||busy?'<div class="xsel">'+pics.map(function(p,i){ return '<div class="xs-it"><img src="data:image/jpeg;base64,'+p.data+'" alt=""><button type="button" data-rm="'+i+'" aria-label="빼기">×</button></div>'; }).join('')+(busy?'<div class="xs-it hz-w">준비 중</div>':'')+'</div>':'')+
      (pics.length<max?'<div class="xpick">'+(mob?'<label class="xbtn main"><input type="file" accept="image/*" capture="environment" hidden>'+ICON.transfer+'<span>사진 촬영</span></label>':'')+'<label class="xbtn main"><input type="file" accept="image/*" multiple hidden>'+ICON.image+'<span>'+(mob?'앨범에서 선택':'사진 선택')+'</span></label></div>':'');
    el.querySelectorAll('[data-rm]').forEach(function(b){ b.onclick=function(){ pics.splice(+b.dataset.rm,1); draw(); }; });
    el.querySelectorAll('input').forEach(function(i){ i.onchange=function(){ add([].slice.call(i.files||[])); }; });
  }
  function add(fs){
    if(fs.length>max-pics.length){ toast('사진은 '+max+'장까지 올릴 수 있습니다.'); fs=fs.slice(0,max-pics.length); }
    if(!fs.length) return; busy=1; draw();
    fs.reduce(function(p,f){ return p.then(function(){ return hzPrep(f); }).then(function(d){ pics.push(d); },function(){ toast('열 수 없는 사진입니다. 다른 사진을 선택해 주십시오.'); }); },Promise.resolve()).then(function(){ busy=0; draw(); });
  }
  draw(); return {busy:function(){ return !!busy; }};
}
function newCid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,10); }
/* 뒤에서 등록 (지게차 점검, 현장 등록): 창을 바로 닫고 화면에 먼저 보인 다음 차례로 보냄.
   보내기 전에 앱이 닫혀도 남도록 휴대폰에 잠깐 보관하고, 등록되면 바로 지움. 같은 cid 라 두 번 등록되지 않음 */
var bgJ=[], bgBad=[], bgHit={}, bgBusy=false, bgT=0;
function bgDb(fn){ return window.SAMPLE?Promise.resolve([]):ptDb(fn,'fuelcell_send'); }
function bgAdd(pg,fn,lb,d,v,back){
  var j={cid:d.cid||newCid(),pg:pg,fn:fn,lb:lb,d:d,v:v,back:back||null,user:D.user.name,t:Date.now(),mem:true}; bgJ.push(j); bgApply(j); if(pg==='fork') fkBadge();
  bgDb(function(s){ return s.put(Object.assign({},j,{mem:false})); }).then(function(){ j.mem=false; if(bgJ.indexOf(j)<0) bgDel(j); csBar(); }).catch(function(){}); bgDraw(pg); bgRun();
}
function bgDel(j){ bgDb(function(s){ return s.delete(j.cid); }).catch(function(){}); }
function bgDraw(pg){ if(route!==pg) return; if(pg==='fork'){ if(fk) fkDraw(); } else if(hz){ if(hzOpen) hzDetail(hzOpen); else hzList(); } }
/* 아직 보내지 않은 일을 화면 자료에 얹음 */
function bgApply(j){
  var v=Object.assign({},j.v,{wait:true}), x;
  if(j.pg==='fork'){ if(!fk) return;
    if(j.fn==='addForkCheck'){ if(v.day.slice(0,7)!==fk.ym&&v.day!==fk.day) return; fk.list=fk.list.filter(function(y){ return y.fork!==v.fork||y.day!==v.day; }); fk.list.unshift(v); return; }
    x=fk.list.filter(function(y){ return y.id===v.id; })[0]; if(!x) return; if(x.fix==='조치 필요'&&D.fork&&D.fork.wait) D.fork.wait--; Object.assign(x,v); return; }
  if(!hz) return; var M=hz.month&&hz.month[v.type||'H'];
  if(j.fn==='addHazard'){ hz.items.unshift(v); if(M&&v.at.slice(0,7)===hz.month.ym) M.open++; return; }
  x=hz.items.filter(function(y){ return y.id===v.id; })[0]; if(!x||x.done) return; M=hz.month&&hz.month[x.type||'H']; if(M&&x.at.slice(0,7)===hz.month.ym){ M.done++; M.open--; } Object.assign(x,v);
}
function bgMerge(pg){ bgJ.forEach(function(j){ if(j.pg===pg) bgApply(j); }); }
function bgRun(){
  csBar(); var j=bgJ[0]; if(!j||bgBusy||!D) return; bgBusy=true; clearTimeout(bgT);
  /* 끊겨서 늦게 보내면 몇 분 전에 적은 것인지 알려 그 시각으로 기록함 */
  var ago=Math.floor((Date.now()-(j.t0||j.t))/6e4); call(j.fn,token,ago>1&&/^add/.test(j.fn)?Object.assign({},j.d,{ago:ago}):j.d).then(function(r){ bgBusy=false; if(bgJ[0]!==j) return bgRun();
    if(r.expired){ j.ex=true; csBar(); return; }
    if(!r.ok&&/^서버 오류/.test(r.message||'')&&(j.n=(j.n||0)+1)<4){ bgT=setTimeout(bgRun,2000); return; }
    bgJ.shift(); bgDel(j); bgHit[j.pg]=true; if(!r.ok) bgBad.push([j,r]); else if(hzOpen==='new_'+j.cid&&r.id) hzOpen=String(r.id);
    if(bgJ.length) return bgRun(); csBar(); var h=bgHit; bgHit={};
    Promise.all([h.fork?fkLoad():0,h.hazard?hzLoad():0]).then(function(){ if(h.hazard&&route==='hazard'&&hzOpen&&!document.querySelector('.modal')) hzDetail(hzOpen); bgTell(); });
  }).catch(function(){ bgBusy=false; if(bgJ[0]!==j) return bgRun(); j.off=(j.off||0)+1; csBar(); bgT=setTimeout(bgRun,Math.min(20000,2000*j.off)); });
}
function bgTell(){
  if(!bgBad.length) return; if(!D){ bgBad=[]; return; } if(document.querySelector('.modal')){ setTimeout(bgTell,400); return; }
  var q=bgBad.shift(), j=q[0], b=j.back, t=j.d.action||(j.fn==='fixForkCheck'?j.d.note:''); if(b){ var K=b.pg==='fork'?fkDraft:hzDraft; b.dr.cid=newCid(); if(!K[b.k]||!K[b.k].pics.length) K[b.k]=b.dr; }
  modal('<h2>등록되지 않았습니다</h2><p class="kinfo" style="font-size:16px;line-height:1.6"><b>'+esc(j.lb)+'</b><br>'+esc(q[1].message||'다시 시도해 주십시오.')+(b?'<br>적은 내용과 사진은 등록 창에 그대로 있습니다.':t?'<br>적은 내용: '+esc(t):'')+'</p><div class="acts"><button class="btn" data-close>확인</button></div>');
  if(bgBad.length) setTimeout(bgTell,400);
}
/* 앱을 다시 열었을 때 보내지 못하고 남은 것을 이어서 보냄 */
function bgLoad(){ if(!FIELD||!D||!can('hazard')) return; bgJ.forEach(function(j){ j.ex=false; });
  bgDb(function(s){ return s.getAll(); }).then(function(L){ if(!D) return; (L||[]).filter(function(x){ return x.user===D.user.name&&!bgJ.some(function(j){ return j.cid===x.cid; }); }).sort(function(a,b){ return a.t-b.t; }).forEach(function(j){ j.off=0; j.n=0; j.t0=j.t0||j.t; j.t=Date.now(); bgJ.push(j); bgApply(j); bgDraw(j.pg); }); bgRun(); }).catch(function(){}); }
window.addEventListener('online',function(){ if(bgJ.length) bgRun(); });
function nowAt(){ return new Date(Date.now()+324e5).toISOString().slice(0,16).replace('T',' '); }
/* 보내기 공용: 실패하면 창을 그대로 두어 다시 누를 수 있게 함 (같은 cid 라 두 번 등록되지 않음) */
function hzSend(btn,err,fn,d,done){
  btn.disabled=true; err.textContent=''; var t=btn.textContent; btn.textContent='등록 중…';
  call(fn,token,d).then(function(r){ if(!r.ok){ btn.disabled=false; btn.textContent=t; err.textContent=r.message; return; } done(r); })
    .catch(function(){ btn.disabled=false; btn.textContent=t; err.textContent='등록하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오. 입력한 내용은 그대로 있습니다.'; });
}
function hzForm(){
  var T=hzT, V=HZX[T], S=T==='S', Q=T==='M', d=hzDraft[T]||(hzDraft[T]={type:T,area:'',kind:'',issue:'',why:'',part:'',qty:'',pics:[],cid:newCid()}), max=hz.maxPics;
  var seg=function(id,list,v){ return '<div class="hz-s" id="'+id+'">'+list.map(function(x){ return '<button type="button" data-v="'+esc(x)+'" class="'+(v===x?'on':'')+'">'+esc(x)+'</button>'; }).join('')+'</div>'; };
  var m=modal('<h2>'+HZN[T]+' 등록</h2><label class="f">'+V.pic+' (최대 '+max+'장)</label><div id="hP"></div>'+(Q?'<label class="f">'+V.kind+'</label>'+seg('hK',hz.mkinds,d.kind)+'<div class="hz-q"><div><label class="f" for="hN1">품번</label><input class="inp" id="hN1" list="hNl" maxlength="60" autocomplete="off" autocapitalize="characters" value="'+esc(d.part)+'"><datalist id="hNl"></datalist></div><div><label class="f" for="hN2">수량</label><input class="inp" id="hN2" type="number" inputmode="numeric" min="1" value="'+esc(d.qty)+'"></div></div>':'')+'<label class="f">'+V.area+'</label>'+seg('hA',hz.areas,d.area)+(Q?'':'<label class="f">'+V.kind+'</label>'+seg('hK',S?hz.s5kinds:hz.kinds,d.kind))+
    '<label class="f" for="hI">'+V.issue+'</label><textarea class="inp" id="hI" maxlength="1000" placeholder="'+V.ie+'">'+esc(d.issue)+'</textarea>'+
    '<label class="f" for="hW">'+V.why+'</label><textarea class="inp" id="hW" maxlength="1000" placeholder="'+V.we+'">'+esc(d.why)+'</textarea>'+
    '<p class="kinfo">작성자 '+esc(D.user.name)+' · 날짜는 자동으로 기록됩니다.</p><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG">등록</button></div>',{locked:true,nofocus:true});
  var pk=hzPicker($('hP'),d.pics,max);
  [['hA','area'],['hK','kind']].forEach(function(s){ $(s[0]).querySelectorAll('button').forEach(function(b){ b.onclick=function(){ d[s[1]]=b.dataset.v; $(s[0]).querySelectorAll('button').forEach(function(c){ c.classList.toggle('on',c===b); }); }; }); });
  $('hI').oninput=function(){ d.issue=this.value; }; $('hW').oninput=function(){ d.why=this.value; };
  if(Q){ $('hN2').oninput=function(){ d.qty=this.value; };   // 품번: 자재 목록에 있으면 입력하는 대로 골라 줌
    var sug=function(){ var v=$('hN1')&&$('hN1').value.trim().toUpperCase(); if(!v||!parts) return; $('hNl').innerHTML=parts.items.filter(function(x){ return String(x.p).toUpperCase().indexOf(v)>=0; }).slice(0,20).map(function(x){ return '<option value="'+esc(x.p)+'">'+esc(x.nm)+'</option>'; }).join(''); };
    $('hN1').oninput=function(){ d.part=this.value; sug(); }; if(can('parts')&&!parts) ptLoad().then(sug).catch(function(){}); }
  $('hX').onclick=m.close;
  $('hG').onclick=function(){
    var e=pk.busy()?'사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.':!d.pics.length?'사진을 1장 이상 올려 주십시오.':Q&&!d.kind?'구분을 선택해 주십시오.':Q&&!d.part.trim()?'품번을 입력해 주십시오.':Q&&!(+d.qty>0)?'수량을 입력해 주십시오.':!d.area?(T==='H'?'공정을':'장소를')+' 선택해 주십시오.':!d.kind?(S?'해당 항목을':'분류를')+' 선택해 주십시오.':!d.issue.trim()?(Q?'무슨 일이 있었는지':'무엇이 문제인지')+' 입력해 주십시오.':T==='H'&&!d.why.trim()?'왜 위험한지 입력해 주십시오.':'';
    if(e){ $('hE').textContent=e; return; }
    delete hzDraft[T]; m.close(); hzF='open'; toast(HZN[T]+' 등록을 마쳤습니다. '+(Q?'조치가 끝나면 대책과 사진을 올려 주십시오.':'조치 후 사진을 올리면 이번 달 건수에 포함됩니다.'));
    bgAdd('hazard','addHazard',HZN[T]+' 등록',{type:T,area:d.area,kind:d.kind,issue:d.issue,why:d.why,part:d.part,qty:d.qty,photos:d.pics,cid:d.cid},{id:'new_'+d.cid,type:T,done:false,at:nowAt(),area:d.area,kind:d.kind,who:D.user.name,issue:d.issue.trim(),why:d.why.trim(),part:Q?d.part.trim():'',qty:Q?String(d.qty):'',keep:'',noti:'',pics:d.pics.map(function(p){ return p.thumb; }),dpics:[],n:d.pics.length,dn:0},{pg:'hazard',k:T,dr:d});
  };
}
function hzDoneForm(x){
  var V=HZX[x.type||'H'], S=x.type==='S', Q=x.type==='M', pics=[], cid=newCid(), max=(hz&&hz.maxPics)||4;
  var m=modal('<h2>조치 완료 등록</h2><p class="muted" style="margin-top:4px">'+esc(x.issue)+'</p><label class="f">'+V.ap+' (최대 '+max+'장)</label><div id="hP"></div>'+(Q?'<label class="f" for="hW">원인</label><textarea class="inp" id="hW" maxlength="1000" placeholder="'+V.we+'">'+esc(x.why)+'</textarea>':'')+'<label class="f" for="hC">'+V.act+'</label><textarea class="inp" id="hC" maxlength="1000" placeholder="'+V.ae+'"></textarea>'+(S?'<label class="f" for="hU">유지 관리 방법 (선택)</label><input class="inp" id="hU" maxlength="300" placeholder="예: 매일 퇴근 전 빈자리 확인">':'')+(Q?'<label class="f" for="hU">통보처 / 통보일 (선택)</label><input class="inp" id="hU" maxlength="200" placeholder="예: 생산 담당 / 당일">':'')+
    '<p class="kinfo">조치자 '+esc(D.user.name)+' · 날짜는 자동으로 기록됩니다.</p><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG">조치 완료</button></div>',{locked:true,nofocus:true});
  var pk=hzPicker($('hP'),pics,max); $('hX').onclick=function(){ if((pics.length||$('hC').value.trim())&&!confirm('입력한 내용이 사라집니다. 닫으시겠습니까?')) return; m.close(); };
  $('hG').onclick=function(){
    var a=$('hC').value.trim(), e=pk.busy()?'사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.':!pics.length?V.ap+'을 1장 이상 올려 주십시오.':Q&&!$('hW').value.trim()?'원인을 입력해 주십시오.':!a?'조치 내용을 입력해 주십시오.':''; if(e){ $('hE').textContent=e; return; }
    var o={id:x.id,action:a,keep:S?$('hU').value.trim():'',why:Q?$('hW').value.trim():'',noti:Q?$('hU').value.trim():'',photos:pics,cid:cid}, v={id:x.id,done:true,action:a,keep:o.keep,noti:o.noti,dat:nowAt(),dwho:D.user.name,dpics:pics.map(function(p){ return p.thumb; }),dn:pics.length}; if(Q) v.why=o.why;
    m.close(); toast('조치 완료로 등록했습니다.'); bgAdd('hazard','doneHazard',HZN[x.type||'H']+' 조치 완료',o,v); window.scrollTo(0,0);
  };
}
/* 엑셀 내려받기: 2027 KPI 엑셀 [잠재위험]·[3정5S]·[오불출·납입이상] 시트와 양식(한 건에 10줄, B~I열)·너비·높이가 같고, 사진은 칸 안에 넣음 */
function hzExport(){
  var T=hzT, TT=T==='M'?['M']:['H','S'], shr=true, all=hz.items.filter(function(x){ return TT.indexOf(x.type||'H')>=0; }), ms=[]; all.forEach(function(x){ var m=x.at.slice(0,7); if(ms.indexOf(m)<0) ms.push(m); }); ms.sort().reverse();
  var m=modal('<h2>엑셀 내려받기</h2><label class="f">양식</label><div class="hz-s" id="hF"><button type="button" class="on" aria-pressed="true">매월 공유용</button><button type="button" aria-pressed="false">KPI 엑셀 양식</button></div><label class="f" for="hM">등록한 달</label><select class="inp" id="hM">'+ms.map(function(v){ return '<option value="'+v+'">'+v.slice(0,4)+'년 '+(+v.slice(5))+'월</option>'; }).join('')+'<option value="">전체</option></select>'+
    '<p class="kinfo" id="hN"></p><div class="xprog hidden" id="hPr"><div><i id="hBar"></i></div><span id="hPt"></span></div><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG">내려받기</button></div>',{locked:true,nofocus:true});
  var stop=false, pick=function(t){ var v=$('hM').value; return all.filter(function(x){ return (!v||x.at.slice(0,7)===v)&&(t||(shr?x.type||'H':T))===(x.type||'H'); }).reverse(); };
  var info=function(){ var L=pick(), ts=shr?TT:[T]; $('hN').textContent=ts.map(function(t){ return HZN[t]+' '+pick(t).length+'건'; }).join(' · ')+', 사진 '+L.reduce(function(a,x){ return a+x.n+x.dn; },0)+'장'+(shr?'. 개선 전·후 사진이 나란히 들어간 A4 가로 표입니다.'+(TT[1]?' 잠재위험과 3정5S가 시트로 나뉩니다.':''):T==='M'?'':'. KPI 엑셀로 옮긴 뒤 증빙 확인을 선택한 건만 실적에 집계됩니다.'); $('hG').disabled=!L.length; }; info();
  $('hF').querySelectorAll('button').forEach(function(b,i){ b.onclick=function(){ if($('hM').disabled) return; shr=!i; $('hF').querySelectorAll('button').forEach(function(c){ c.classList.toggle('on',c===b); c.setAttribute('aria-pressed',c===b); }); info(); }; });
  $('hM').onchange=info; $('hX').onclick=function(){ stop=true; m.close(); };
  $('hG').onclick=function(){
    var btn=this, ym=$('hM').value, L=pick(), pics={};
    btn.disabled=$('hM').disabled=true; $('hE').textContent=''; $('hPr').classList.remove('hidden');
    hzPull(L,pics,function(a,n){ $('hBar').style.width=(n?Math.round(a/n*100):100)+'%'; $('hPt').textContent='사진 '+a+' / '+n; },function(){ return stop; }).then(function(z){ if(stop) return; var bad=z.bad;
      if(z.n&&bad===z.n) throw new Error('사진을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.');
      saveBlob(shr?{blob:hzShare(TT.map(function(t){ return [t,pick(t)]; }).filter(function(q){ return q[1].length; }),pics,ym),name:TT.map(function(t){ return HZN[t]; }).join('·')+'_'+(ym||'전체')+'.xlsx'}:{blob:hzXlsx(L,pics,ym,T),name:HZN[T]+'_'+(ym||'전체')+'.xlsx'}); m.close();
      if(bad) alert('사진 '+bad+'장을 불러오지 못했습니다. 엑셀에 「사진 누락」으로 표시했으니 다시 내려받아 주십시오.'); else toast('엑셀을 내려받았습니다.');
    }).catch(function(e){ if(stop) return; btn.disabled=$('hM').disabled=false; $('hPr').classList.add('hidden'); $('hE').textContent=e.message; });
  };
}
function hzShrink(b64,max){ return new Promise(function(res,rej){ var im=new Image(); im.onload=function(){ var d=drawTo(im,max||1000,max?0.7:0.8); canvasBlob(d).then(function(b){ return new Response(b).arrayBuffer(); }).then(function(a){ res({w:d.c.width,h:d.c.height,b:new Uint8Array(a)}); }).catch(rej); }; im.onerror=rej; im.src='data:image/jpeg;base64,'+b64; }); }
/* 글이 길면 줄 수를 어림해 행 높이를 정함 */
function hzLines(s){ return String(s).split('\n').reduce(function(a,l){ var w=0; for(var i=0;i<l.length;i++) w+=l.charCodeAt(i)>255?2:1.1; return a+Math.max(1,Math.ceil(w/60)); },0); }
function hzTexts(x){ var T=x.type||'H', S=T!=='H', nl=x.issue.split('\n'), title=nl[0].length>45?nl[0].slice(0,44)+'…':nl[0], body=(title===x.issue&&(x.why||!S)?'':x.issue+'\n')+(x.why?HZX[T].w+x.why:''); return {title:title,body:body.replace(/\n$/,'')}; }
function hzRowH(a,b){ return Math.min(400,Math.max(56,Math.max(hzLines(a),hzLines(b||''))*14+8)); }
function xDay(d){ return d?Math.round((Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))-Date.UTC(1899,11,30))/864e5):null; }
/* 사진 여러 장 받기: 4장씩 나누어 받고 실패하면 한 번 더. pics 에 이미 있는 사진은 다시 받지 않음 */
function hzPull(L,pics,step,stopped,fn){
  var jobs=[], small={}, done=0, bad=0, at=0; L.forEach(function(x){ for(var k=0;k<2;k++) for(var i=0;i<(k?x.dn:x.n);i++) jobs.push([x.id,k,i]); if(x.sz) small[x.id]=x.sz; });
  step(0,jobs.length);
  var get=function(j,again){ return call(fn||'getHazardPhoto',token,j[0],j[1],j[2]).then(function(r){ if(!r.ok) throw new Error(r.message); return hzShrink(r.data,small[j[0]]); }).catch(function(e){ if(again&&!stopped()) return get(j,false); throw e; }); };
  var work=function(){ if(stopped()||at>=jobs.length) return Promise.resolve(); var j=jobs[at++], key=j.join('_');
    return (pics[key]?Promise.resolve(pics[key]):get(j,true)).then(function(p){ pics[key]=p; },function(){ bad++; }).then(function(){ done++; if(!stopped()) step(done,jobs.length); return work(); }); };
  return Promise.all([work(),work(),work(),work()]).then(function(){ return {n:jobs.length,bad:bad}; });
}
/* 사진 칸(4열, 약 395×200픽셀) 안에 비율을 지켜, 가장 크게 보이는 줄 수로 배치 */
function hzPut(pics,x,k,c,r,reg){
  var anc='', CW=99, n=k?x.dn:x.n, W=4*CW-12, H=192, g=4, miss=0, best=-1, cols=1, bw, bh, P=[]; for(var q=0;q<n;q++) if(pics[[x.id,k,q].join('_')]) P.push(pics[[x.id,k,q].join('_')]);
    for(var cc=1;cc<=n;cc++){ var rr=Math.ceil(n/cc), w1=(W-g*(cc-1))/cc, h1=(H-g*(rr-1))/rr, sum=P.reduce(function(a,p){ var z=Math.min(w1/p.w,h1/p.h); return a+p.w*p.h*z*z; },0); if(sum>best){ best=sum; cols=cc; bw=w1; bh=h1; } }
    for(var i=0;i<n;i++){ var p=pics[[x.id,k,i].join('_')]; if(!p){ miss++; continue; }
      var z=Math.min(bw/p.w,bh/p.h), w=p.w*z, h=p.h*z, rows=Math.ceil(n/cols), l=6+(W-(cols*(bw+g)-g))/2+(i%cols)*(bw+g)+(bw-w)/2, tp=4+(H-(rows*(bh+g)-g))/2+Math.floor(i/cols)*(bh+g)+(bh-h)/2, id=reg(p), e=function(v){ return Math.round(v*9525); };
      var at=function(tag,xx,yy){ var ci=Math.min(3,Math.floor(xx/CW)); return '<xdr:'+tag+'><xdr:col>'+(c+ci)+'</xdr:col><xdr:colOff>'+e(xx-ci*CW)+'</xdr:colOff><xdr:row>'+(r-1)+'</xdr:row><xdr:rowOff>'+e(yy)+'</xdr:rowOff></xdr:'+tag+'>'; };
      anc+='<xdr:twoCellAnchor editAs="oneCell">'+at('from',l,tp)+at('to',l+w,tp+h)+
        '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+id[0]+'" name="'+(k?'조치 후':'조치 전')+' '+x.id+'-'+(i+1)+'"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="'+id[1]+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+e(w)+'" cy="'+e(h)+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>'; }
  return {xml:anc,miss:miss};
}
/* 매월 공유용: 한 줄에 한 건, 지적사항·개선 완료 사진을 나란히. A4 가로 한 장에 3건. S = [[종류, 건들]] 이고 종류마다 시트 하나 */
function hzShare(S,pics,ym){
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS='http://schemas.openxmlformats.org/', R=NS+'officeDocument/2006/relationships', t=function(v){ return esc(String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')); };
  var W=[7,10,10,36,36,12,12,16,19], C='ABCDEFGHI', px=function(i){ return Math.round(W[i]*7+5); }, F=function(z,c,b){ return '<font>'+(b?'<b/>':'')+'<sz val="'+z+'"/><color rgb="FF'+c+'"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>'; };
  var xf=function(f,l,b,n,h){ return '<xf xfId="0" fontId="'+f+'" fillId="'+l+'" borderId="'+b+'" numFmtId="'+n+'" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="'+h+'" vertical="center" wrapText="1"/></xf>'; }, sd=['left','right','top','bottom'].map(function(n){ return '<'+n+' style="thin"><color rgb="FF7F8794"/></'+n+'>'; }).join('');
  // 0 기본 1 제목 2 요약 3 머리글 4 칸 5 날짜 6 유효성 점검 예정일 7 진행 중
  var sty=X+'<styleSheet xmlns="'+NS+'spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="mm&quot;월&quot;\\ dd&quot;일&quot;"/><numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd&quot; 예정&quot;"/></numFmts><fonts count="6">'+F(10,'1B1F28')+F(17,'1B1F28',1)+F(10,'5B6270')+F(10,'FFFFFF',1)+F(9,'7F8794')+F(10,'C02A15',1)+'</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2F5597"/></patternFill></fill></fills><borders count="2"><border/><border>'+sd+'</border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf xfId="0"/>'+
    xf(1,0,0,0,'left').replace(' wrapText="1"','')+xf(2,0,0,0,'right').replace(' wrapText="1"','')+xf(3,2,1,0,'center')+xf(0,0,1,0,'center')+xf(0,0,1,164,'center')+xf(4,0,1,165,'center')+xf(5,0,1,0,'center')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var after=function(d){ var y=+d.slice(0,4), m=+d.slice(5,7)+3, q=Math.min(+d.slice(8,10),new Date(y,m,0).getDate()); return ymd(new Date(y,m-1,q)); };
  return xlPack(S.map(function(s){
    var T=s[0], L=s[1], md=[], anc='', rows='', mg=['A1:E1','F1:I1'], brk=[], used=0, reg=function(p){ var v=md.push(p); return [v+1,'rId'+v]; };
    var cell=function(c,r,st,v){ return '<c r="'+C[c]+r+'" s="'+st+'"'+(v==null||v===''?'/>':typeof v==='number'?'><v>'+v+'</v></c>':' t="inlineStr"><is><t xml:space="preserve">'+t(v)+'</t></is></c>'); }, line=function(r,h,a){ rows+='<row r="'+r+'" ht="'+h+'" customHeight="1">'+a.map(function(q,c){ return cell(c,r,q[0],q[1]); }).join('')+'</row>'; };
    /* 가로 사진 한 장: 칸에 꽉 차게 (넘치는 위아래나 양옆은 안 보이게만 하고 원본은 그대로) */
    var fill=function(p,nm,c,r,cr){ var id=reg(p), pr=p.w/p.h, u=Math.round((pr<cr?1-pr/cr:1-cr/pr)*5e4); return '<xdr:twoCellAnchor editAs="twoCell"><xdr:from><xdr:col>'+c+'</xdr:col><xdr:colOff>9525</xdr:colOff><xdr:row>'+(r-1)+'</xdr:row><xdr:rowOff>9525</xdr:rowOff></xdr:from><xdr:to><xdr:col>'+(c+1)+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+r+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+id[0]+'" name="'+nm+'"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="'+id[1]+'"/><a:srcRect '+(pr<cr?'t="'+u+'" b="'+u+'"':'l="'+u+'" r="'+u+'"')+'/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>'; };
    var tit={H:'잠재위험 발굴 · 개선 현황',S:'3정5S 개선 현황',M:'오불출 · 납입이상 개선 현황'}[T];
    line(1,32,[[1,(ym?ym.slice(0,4)+'년 '+(+ym.slice(5))+'월 ':'')+tit],[1],[1],[1],[1],[2,'(주)광진티엘에스 익산 퓨얼셀팀   |   등록 '+L.length+'건 · 개선 완료 '+L.filter(function(x){ return x.done; }).length+'건'],[2],[2],[2]]);
    line(2,32,['순번','일자',HZX[T].area,T==='M'?'발생 내용':'지적사항','개선 완료','담당자','완료일','유효성 점검\n(3개월 후)','비 고'].map(function(h){ return [3,h]; }));
    L.forEach(function(x,i){
      var r=3+i*2, PH=124, a=(T==='M'?x.kind+' · '+x.part+' '+x.qty+'개\n':'')+x.issue, b=x.done?x.action:'개선 진행 중', w=function(v){ return fkLines(v,36); }, th=Math.min(200,Math.max(46,Math.max(w(a),w(b))*14+8)), d=x.done&&x.dat?x.dat.slice(0,10):'';
      if(i&&used+PH+th>520){ brk.push(r-1); used=0; } used+=PH+th;
      var put=function(k,n,c){ var P=[]; for(var q=0;q<n;q++){ var p=pics[[x.id,k,q].join('_')]; if(p) P.push(p); } var nm=k?'개선 후 '+(i+1):'지적사항 '+(i+1); anc+=n===1&&P[0]&&P[0].w/P[0].h>=1.2?fill(P[0],nm,c,r,px(c)/(PH*4/3)):fkPut(P,n,nm,c,c,r,Math.round(PH*4/3),reg,3,px); return P.length<n?'사진 누락 '+(n-P.length)+'장':n?null:k&&!x.done?'':'사진 없음'; };
      var end=[[4,d?x.dwho:''],[5,d?xDay(d):null],[6,d?xDay(after(d)):null],[4,T==='S'?x.keep:T==='M'?x.noti:'']], area=x.area==='LOC'?'물류창고':x.area;
      line(r,PH,[[4,i+1],[5,xDay(x.at.slice(0,10))],[4,area],[4,put(0,x.n,3)],[4,put(1,x.dn,4)]].concat(end)); line(r+1,th,[[4],[5],[4],[4,a],[x.done?4:7,b],[4],[5],[6],[4]]);
      'ABCFGHI'.split('').forEach(function(c){ mg.push(c+r+':'+c+(r+1)); }); });
    return [HZN[T],X+'<worksheet xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+W.map(function(w,i){ return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'; }).join('')+'</cols><sheetData>'+rows+'</sheetData><mergeCells count="'+mg.length+'">'+mg.map(function(q){ return '<mergeCell ref="'+q+'"/>'; }).join('')+'</mergeCells><printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.45" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter>'+(brk.length?'<rowBreaks count="'+brk.length+'" manualBreakCount="'+brk.length+'">'+brk.map(function(q){ return '<brk id="'+q+'" max="16383" man="1"/>'; }).join('')+'</rowBreaks>':'')+(md.length?'<drawing r:id="rId1"/>':'')+'</worksheet>',md,anc,'$1:$2'];
  }),sty);
}
function hzXlsx(L,pics,ym,T){
  var V=HZX[T||'H'], Q=T==='M';
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS='http://schemas.openxmlformats.org/', R=NS+'officeDocument/2006/relationships', DR=NS+'drawingml/2006/', PK=NS+'package/2006/';
  var t=function(v){ return esc(String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')); }, media=[], anc='';
  var cell=function(c,r,s,v){ return v==null||v===''?'<c r="'+c+r+'" s="'+s+'"/>':typeof v==='number'?'<c r="'+c+r+'" s="'+s+'"><v>'+v+'</v></c>':'<c r="'+c+r+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+t(v)+'</t></is></c>'; };
  var day=xDay;
  var put=function(x,k,c,r){ var z=hzPut(pics,x,k,c,r,function(p){ var n=media.push(p); return [n+1,'rId'+n]; }); anc+=z.xml; return z.miss?'사진 누락 '+z.miss+'장':null; };
  var C='BCDEFGHI'.split(''), last=Math.max(4,L.length*10+4), mg=['B2:I2','B3:I3'], brk='';
  var line=function(r,h,a){ return '<row r="'+r+'" ht="'+h+'" customHeight="1">'+a.map(function(q,c){ return cell(C[c],r,q[0],q[1]); }).join('')+'</row>'; }, two=function(st,a,b){ return [[st,a],[st],[st],[st],[st,b],[st],[st],[st]]; }, wide=function(a,b){ return [[3,a],[7,b],[7],[7],[7],[7],[7],[7]]; }, risk=function(r,a,b){ return '<c r="'+a+r+'" s="6"><f>IF(OR('+b+r+'="",'+String.fromCharCode(b.charCodeAt(0)+1)+r+'=""),"",'+b+r+'*'+String.fromCharCode(b.charCodeAt(0)+1)+r+')</f></c>'; };
  var rows='<row r="1" ht="8" customHeight="1"/><row r="2" ht="32" customHeight="1">'+cell('B',2,1,V.t)+'</row><row r="3" ht="20" customHeight="1">'+cell('B',3,2,(ym?ym.slice(0,4)+'년 '+(+ym.slice(5))+'월':'전체')+'  ·  '+V.u+L.length+'건, 조치 완료 '+L.filter(function(x){ return x.done; }).length+'건')+'</row><row r="4" ht="8" customHeight="1"/>';
  L.forEach(function(x,i){ var r=5+i*10, q=hzTexts(x), title=q.title, body=q.body;
    rows+=line(r,18,['번호','날짜','장소',Q?'구분':'발굴자','조치 담당','상태','완료일','증빙 확인'].map(function(h){ return [3,h]; }))+
      line(r+1,24,[[5,i+1],[8,day(x.at)],[4,x.area==='LOC'?'물류창고':x.area],[4,Q?x.kind:x.who],[4,x.dwho],[4,x.done?'완료':'진행 중'],[8,day(x.dat)],[4]])+line(r+2,24,wide('제목',title))+line(r+3,18,two(9,V.b[0],V.b[1]))+
      line(r+4,150,two(10,put(x,0,1,r+4),put(x,1,5,r+4)))+line(r+5,18,two(3,V.c[0],V.c[1]))+line(r+6,hzRowH(body,x.action),two(7,body,x.action))+
      (V.r?line(r+7,24,[[3,V.r[0]],[4,V.v(x)[0]],[4],[4],[3,V.r[1]],[7,V.v(x)[1]],[7],[7]]):'<row r="'+(r+7)+'" ht="24" customHeight="1">'+cell('B',r+7,3,'조치 전 위험도')+cell('C',r+7,4)+cell('D',r+7,4)+risk(r+7,'E','C')+cell('F',r+7,3,'조치 후 위험도')+cell('G',r+7,4)+cell('H',r+7,4)+risk(r+7,'I','G')+'</row>')+line(r+8,24,wide('효과 확인'))+'<row r="'+(r+9)+'" ht="20" customHeight="1"/>';
    [[2,'C','I'],[3,'B','E'],[3,'F','I'],[4,'B','E'],[4,'F','I'],[5,'B','E'],[5,'F','I'],[6,'B','E'],[6,'F','I'],[8,'C','I']].concat(V.r?[[7,'C','E'],[7,'G','I']]:[]).forEach(function(m){ mg.push(m[1]+(r+m[0])+':'+m[2]+(r+m[0])); });
    if(i%2&&i<L.length-1) brk+='<brk id="'+(r+9)+'" max="16383" man="1"/>'; });
  var W=[2,13.4,13.4,13.4,13.4,13.4,13.4,13.4,13.4], fill=function(c){ return '<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/></patternFill></fill>'; }, font=function(z,c,b){ return '<font>'+(b?'<b/>':'')+'<sz val="'+z+'"/><color rgb="FF'+c+'"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>'; };
  var xf=function(f,l,b,n,h,w){ return '<xf xfId="0" fontId="'+f+'" fillId="'+l+'" borderId="'+b+'" numFmtId="'+n+'" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"'+(h?' horizontal="'+h+'"':'')+(w?' wrapText="1"':'')+'/></xf>'; }, side=function(n){ return '<'+n+' style="thin"><color rgb="FFDDE0E6"/></'+n+'>'; };
  var styles='<styleSheet xmlns="'+NS+'spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="165" formatCode="0&quot;점&quot;"/></numFmts><fonts count="7">'+font(10,'1B1F28')+font(16,'1B1F28',1)+font(9,'6B7280')+font(9,'6B7280',1)+font(12,'D93A22',1)+font(11,'1B1F28',1)+font(10,'FFFFFF',1)+'</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+fill('1B1F28')+fill('F4F5F7')+'</fills><borders count="2"><border/><border>'+side('left')+side('right')+side('top')+side('bottom')+'</border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="11">'+
    '<xf xfId="0"/>'+xf(1,0,0,0)+xf(2,0,0,0)+xf(3,3,1,0,'center')+xf(0,0,1,0,'center')+xf(4,0,1,0,'center')+xf(5,0,1,165,'center')+xf(0,0,1,0,'left',1)+xf(0,0,1,164,'center')+xf(6,2,1,0,'center')+xf(2,0,1,0,'center')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var ov=function(p,c){ return '<Override PartName="/xl/'+p+'.xml" ContentType="application/vnd.openxmlformats-officedocument.'+c+'+xml"/>'; }, rel=function(a){ return X+'<Relationships xmlns="'+PK+'relationships">'+a.map(function(q,i){ return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/'+q[0]+'" Target="'+q[1]+'"/>'; }).join('')+'</Relationships>'; }, pic=media.length>0;
  var f=[['[Content_Types].xml',X+'<Types xmlns="'+PK+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>'+ov('workbook','spreadsheetml.sheet.main')+ov('styles','spreadsheetml.styles')+ov('worksheets/sheet1','spreadsheetml.worksheet')+(pic?ov('drawings/drawing1','drawing'):'')+'</Types>'],
    ['_rels/.rels',rel([['officeDocument','xl/workbook.xml']])],
    ['xl/workbook.xml',X+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheets><sheet name="'+HZN[T||'H']+'" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels',rel([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']])],['xl/styles.xml',X+styles],
    ['xl/worksheets/sheet1.xml',X+'<worksheet xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="B2:I'+last+'"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols>'+W.map(function(w,i){ return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'; }).join('')+'</cols><sheetData>'+rows+'</sheetData><mergeCells count="'+mg.length+'">'+mg.map(function(m){ return '<mergeCell ref="'+m+'"/>'; }).join('')+'</mergeCells><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="portrait" fitToHeight="0"/>'+(brk?'<rowBreaks count="'+brk.split('<brk').slice(1).length+'" manualBreakCount="'+brk.split('<brk').slice(1).length+'">'+brk+'</rowBreaks>':'')+(pic?'<drawing r:id="rId1"/>':'')+'</worksheet>']];
  if(pic){ f.push(['xl/worksheets/_rels/sheet1.xml.rels',rel([['drawing','../drawings/drawing1.xml']])],['xl/drawings/drawing1.xml',X+'<xdr:wsDr xmlns:xdr="'+DR+'spreadsheetDrawing" xmlns:a="'+DR+'main" xmlns:r="'+R+'">'+anc+'</xdr:wsDr>'],['xl/drawings/_rels/drawing1.xml.rels',rel(media.map(function(p,i){ return ['image','../media/image'+(i+1)+'.jpeg']; }))]);
    media.forEach(function(p,i){ f.push(['xl/media/image'+(i+1)+'.jpeg',p.b]); }); }
  return new Blob([zipStore(f)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/* =====================================================================
   KPI 엑셀 올리기 (관리자): 엑셀의 [설정]·[KPI 계획]·[홈페이지]·[홈페이지_활동기록] 시트에서 값만 읽음
   엑셀 파일은 이 화면 안에서만 열고 서버로 보내지 않음
   ===================================================================== */
var KU_BAD='이 파일을 열 수 없습니다. 암호나 문서 보안이 걸려 있으면 해제한 뒤, 엑셀 통합 문서(.xlsx)로 저장해 다시 선택해 주십시오.';
function zipOpen(buf){
  var dv=new DataView(buf), u8=new Uint8Array(buf), e=buf.byteLength-22, F={}, td=new TextDecoder();
  if(buf.byteLength<22||dv.getUint32(0,true)!==0x04034b50) throw new Error(KU_BAD);
  while(e>=0&&dv.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw new Error(KU_BAD);
  for(var p=dv.getUint32(e+16,true),n=dv.getUint16(e+10,true);n>0;n--){ var nl=dv.getUint16(p+28,true); F[td.decode(u8.subarray(p+46,p+46+nl))]={m:dv.getUint16(p+10,true),c:dv.getUint32(p+16,true),s:dv.getUint32(p+20,true),u:dv.getUint32(p+24,true),o:dv.getUint32(p+42,true)}; p+=46+nl+dv.getUint16(p+30,true)+dv.getUint16(p+32,true); }
  var raw=function(name){ var f=F[name], a=f.o+30+dv.getUint16(f.o+26,true)+dv.getUint16(f.o+28,true); return u8.subarray(a,a+f.s); };
  var xml=function(name){ var f=F[name]; if(!f) return Promise.resolve(null);
    if(f.m&&typeof DecompressionStream==='undefined') return Promise.reject(new Error('이 브라우저에서는 엑셀을 읽을 수 없습니다. PC의 크롬이나 엣지에서 다시 해 주십시오.'));
    return (f.m?new Response(new Blob([raw(name)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():Promise.resolve(td.decode(raw(name)))).then(function(t){ return new DOMParser().parseFromString(t,'application/xml'); }); };
  return {F:F,raw:raw,xml:xml};
}
function readXlsx(buf,want){
  /* want 가 없으면 첫 시트만 */
  var xml; try{ xml=zipOpen(buf).xml; }catch(e){ return Promise.reject(e); }
  var tags=function(d,n){ return d?[].slice.call(d.getElementsByTagNameNS('*',n)):[]; }, text=function(el){ return tags(el,'t').filter(function(t){ return t.parentNode.localName!=='rPh'; }).map(function(t){ return t.textContent; }).join(''); };
  return Promise.all([xml('xl/workbook.xml'),xml('xl/_rels/workbook.xml.rels'),xml('xl/sharedStrings.xml')]).then(function(r){
    if(!r[0]) throw new Error(KU_BAD);
    var rel={}, ss=tags(r[2],'si').map(text), out={}; tags(r[1],'Relationship').forEach(function(x){ rel[x.getAttribute('Id')]=x.getAttribute('Target').replace(/^\/?(xl\/)?/,'xl/'); });
    return Promise.all(tags(r[0],'sheet').filter(function(x,i){ return want?want.indexOf(x.getAttribute('name'))>=0:!i; }).map(function(x){ var id=[].slice.call(x.attributes).filter(function(a){ return a.localName==='id'&&a.name!=='sheetId'; })[0];
      return xml(rel[id.value]).then(function(d){ var C={}; tags(d,'c').forEach(function(c){ var t=c.getAttribute('t'), v=tags(c,'v')[0], z=t==='inlineStr'?text(c):v?v.textContent:''; if(z==='') { if(tags(c,'f').length&&!v) C._nocalc=true; return; }
        C[c.getAttribute('r')]=t==='s'?ss[+z]:t==='e'?{err:z}:t==='str'||t==='inlineStr'?z:+z; }); out[x.getAttribute('name')]=C; }); })).then(function(){ return out; });
  });
}
/* 2027년 새 틀: [현황]·[목표]·[설정]과 기록 시트를 읽음. 개인별 숙련도 평가 시트는 읽지 않음 */
var KU_SHEETS=['홈페이지','KPI 계획','설정','홈페이지_활동기록','현황','목표','사고','잠재위험','3정5S','오불출·납입이상','재고실사','공급','시간·비용 절감','미달 대책','월간 의견'];
function kuParse2(W){
  var H=W['현황'], G=W['목표'], Z=W['설정'], errs=[], M='JKLMNOPQRSTU'.split(''), year=+Z.C5, r, need=['사고','잠재위험','3정5S','오불출·납입이상','재고실사','공급','시간·비용 절감'].filter(function(n){ return !W[n]; });
  var s=function(v){ return v==null||typeof v==='object'?'':String(v).trim(); }, num=function(S,c,sn){ var v=S[c]; if(v==null||v===''||v==='-') return null; if(typeof v==='object'||isNaN(+v)){ errs.push('['+sn+'] '+c); return null; } return Math.round(+v*1e4)/1e4; };
  if(need.length) throw new Error('엑셀에 ['+need.join('], [')+'] 시트가 없습니다. 시트 이름을 바꾸지 않은 파일을 선택해 주십시오.');
  if(!(year>=2020&&year<=2100)) throw new Error('[설정] 시트의 연도(C5)를 확인해 주십시오.');
  if(typeof Z.C7!=='number') throw new Error('엑셀 계산 결과가 저장되어 있지 않습니다. 엑셀에서 파일을 열어 저장한 뒤 다시 선택해 주십시오.');
  var day=function(v){ if(typeof v==='number'&&v>40000&&v<80000) return new Date(Math.round((Math.floor(v)-25569)*864e5)).toISOString().slice(0,10); var m=s(v).match(/^(\d{4})[-.\/] ?(\d{1,2})[-.\/] ?(\d{1,2})/); return m?m[1]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[3]).slice(-2):''; };
  var row={}; for(r=11;r<32;r++) if(s(H['C'+r])&&s(H['D'+r])) row[s(H['C'+r])]=r;
  var K=[], X=[], A=[], base=+Z.C7, blank=function(){ return M.map(function(q,i){ return i<base?0:null; }); };
  for(r=6;r<40;r++){ var nm=s(G['C'+r]), dir=s(G['E'+r]); if(!nm||!s(G['B'+r])||!/^(이하|이상)$/.test(dir)) continue; if(!row[nm]) throw new Error('[현황] 시트에 「'+nm+'」 지표가 없습니다.');
    K.push({cat:s(G['B'+r]),name:nm,unit:s(G['D'+r]),dir:dir==='이하'?'↓':'↑',target:num(G,'F'+r,'목표'),desc:s(G['G'+r]),months:M.map(function(q){ return num(H,q+row[nm],'현황'); })}); }
  if(!K.length) throw new Error('[목표] 시트의 내용을 읽지 못했습니다.');
  /* 상세표: 지표마다 목표·실적 + 기록 시트에서 나눈 숫자 */
  var D2={}, add=function(re,item,months){ var k=K.filter(function(x){ return re.test(x.name); })[0]; if(k&&months.some(function(v){ return v!=null; })) (D2[k.name]=D2[k.name]||[]).push({item:item,months:months}); }, cnt={}, up=function(key,m,v){ (cnt[key]=cnt[key]||blank())[m]+=v; if(m>=base) cnt[key][m]=null; };
  var rec=function(sn,type,big,f){ var S=W[sn], step=big?19:10; for(var q=6;q<700;q+=step){ if(s(S['B'+(q+1)])!=='제목') break; var dt=day(S['C'+q]), t=s(S['C'+(q+1)]); if(dt.slice(0,4)!==String(year)) continue;
    var o=f(S,q,big?q+6:q+5,big?q+14:q+5), ok=s(S['I'+q])==='확인', st=s(S['G'+q]); if(o.need&&!ok) st=(st?st+' · ':'')+'증빙 확인 전';
    A.push([dt,o.type||type,o.sub,s(S['D'+q]),(t+(o.p?'\n'+o.p:'')).slice(0,500),(o.a||'').slice(0,500),s(S['F'+q]),st,day(S['H'+q]),o.on(ok)?1:0,o.save||'','']); if(o.key&&o.on(ok)) o.key(+dt.slice(5,7)-1); } };
  var txt=function(S,c){ return s(S[c]); };
  rec('사고','안전사고',true,function(S,q,p,a){ var near=s(S['E'+q])==='아차사고'; return {type:near?'잠재위험':'안전사고',sub:s(S['E'+q]),need:near,on:function(ok){ return near?ok:s(S['E'+q])==='사고'; },key:near?function(m){ up('아차사고',m,1); }:null,p:txt(S,'B'+p),a:txt(S,'F'+a)}; });
  rec('잠재위험','잠재위험',false,function(S,q,p,a){ return {sub:'잠재위험',need:true,on:function(ok){ return ok; },key:function(m){ up('잠재위험',m,1); },p:txt(S,'B'+p),a:txt(S,'F'+a)}; });
  rec('3정5S','3정5S',false,function(S,q,p,a){ return {sub:s(S['C'+(q+6)]),need:true,on:function(ok){ return ok; },p:txt(S,'B'+p),a:txt(S,'F'+a)}; });
  rec('오불출·납입이상','납입이상',false,function(S,q,p,a){ var e=s(S['E'+q]); return {sub:e,on:function(){ return true; },key:function(m){ up('오불출|'+(e||'구분 없음'),m,1); },p:txt(S,'B'+p),a:txt(S,'F'+a)}; });
  rec('시간·비용 절감','개선사례',false,function(S,q,p,a){ var h=num(S,'G'+(q+6),'시간·비용 절감')||0, w=num(S,'I'+(q+6),'시간·비용 절감')||0; return {sub:[h?h+'시간':'',w?w.toLocaleString('ko-KR')+'원':''].filter(Boolean).join(' · '),need:true,on:function(ok){ return ok&&s(S['G'+q])==='완료'&&(h>0||w>0); },key:function(m){ up('시간',m,h); up('금액',m,w); },p:txt(S,'B'+p),a:txt(S,'F'+a)}; });
  var B=W['공급'], J=W['재고실사'], tot=blank(), told=blank(), stop=blank();
  for(r=6;r<=85;r++){ var dt=day(B['C'+r]); if(dt.slice(0,4)!==String(year)) continue; var m=+dt.slice(5,7)-1, ju=s(B['J'+r]), im=s(B['N'+r]), mi=num(B,'O'+r,'공급')||0; if(m<base){ tot[m]++; if(ju==='사전 통보') told[m]++; stop[m]+=mi; }
    A.push([dt,'결품',[ju,im==='없음'?'':im].filter(Boolean).join(' · '),'',(s(B['D'+r])+' '+s(B['E'+r])).trim()+(mi?'\n생산이 멈춘 시간 '+mi+'분':''),s(B['K'+r]),'','','',1,'','']); }
  add(/생산 중단/,'자세히|멈춘 시간(분)',stop); add(/통보율/,'결품·지연|전체',tot); add(/통보율/,'결품·지연|사전 통보',told);
  add(/잠재위험/,'종류별|잠재위험',cnt['잠재위험']||[]); add(/잠재위험/,'종류별|아차사고',cnt['아차사고']||[]);
  Object.keys(cnt).filter(function(k){ return !k.indexOf('오불출|'); }).forEach(function(k){ add(/오불출/,'종류별|'+k.slice(4),cnt[k]); });
  add(/절감/,'줄인 양|시간',cnt['시간']||[]); if((cnt['금액']||[]).some(function(v){ return v>0; })) add(/절감/,'줄인 양|금액(원)',cnt['금액']);
  [['E','실사 품번'],['F','일치 품번'],['G','불일치']].forEach(function(c){ add(/일치율/,'재고실사|'+c[1],M.map(function(q,i){ return i<base?num(J,c[0]+(6+i),'재고실사'):null; })); });
  K.forEach(function(k){ if(k.target!=null) X.push({name:k.name,item:'월 기준|목표',months:M.map(function(){ return k.target; })}); X.push({name:k.name,item:'월 기준|실적',months:k.months}); (D2[k.name]||[]).forEach(function(x){ X.push({name:k.name,item:x.item,months:x.months}); }); });
  /* 월간 의견, 미달 대책 (7차 엑셀은 월간 의견의 '원인과 대책' 칸) */
  var O=[], V=W['월간 의견'], Q=W['미달 대책'], cut=function(v){ return s(v).slice(0,500); };
  if(V){ var old7=/원인/.test(s(V.D5)); for(r=6;r<=17;r++){ if(cut(V['C'+r])) O.push([r-5,'(주요 사항)',cut(V['C'+r]),'',s(V[(old7?'E':'D')+r]),'','']); if(old7&&cut(V['D'+r])) O.push([r-5,'(원인과 대책)','',cut(V['D'+r]),s(V['E'+r]),'','']); } }
  if(Q) for(r=7;r<300;r++){ var qm=+Q['B'+r], qn=s(Q['C'+r]), qw=cut(Q['F'+r]), qp=cut(Q['G'+r]); if(!qw&&!qp) continue;
    if(!(qm>=1&&qm<=12)||!K.some(function(k){ return k.name===qn; })) throw new Error('[미달 대책] 시트 '+r+'번째 줄의 월과 지표를 선택해 주십시오.');
    O.push([qm,qn,qw,qp,s(Q['H'+r]),day(Q['I'+r]),s(Q['J'+r])]); }
  if(errs.length) throw new Error('엑셀에 오류가 난 칸이 있습니다: '+errs.slice(0,5).join(', ')+(errs.length>5?' 외 '+(errs.length-5)+'칸':''));
  return {form:2,year:year,kpis:K,detail:X,acts:A,notes:O,empty:!K.some(function(k){ return k.months.some(function(v){ return v!=null; }); })};
}
/* 읽은 칸 → 서버로 보낼 모양 */
function kuParse(W){
  if(W['현황']&&W['목표']&&W['설정']) return kuParse2(W);
  var H=W['홈페이지'], P=W['KPI 계획'], Z=W['설정'], T=W['홈페이지_활동기록'], errs=[], M='DEFGHIJKLMNO'.split('');
  if(!H||!P||!Z) throw new Error('KPI 엑셀이 아닙니다. [현황], [목표], [설정] 시트가 있는 KPI 파일을 선택해 주십시오.');
  var year=+Z.C4, num=function(S,c,sn){ var v=S[c]; if(v==null||v===''||v==='-') return null; if(typeof v==='object'||isNaN(+v)){ errs.push('['+sn+'] '+c); return null; } return Math.round(+v*1e4)/1e4; }, s=function(v){ return v==null||typeof v==='object'?'':String(v).trim(); };
  if(!(year>=2020&&year<=2100)) throw new Error('[설정] 시트의 연도(C4)를 확인해 주십시오.');
  var plan={}; for(var r=6;r<60;r++){ var nm=s(P['C'+r]); if(nm) plan[nm]={t:num(P,'F'+r,'KPI 계획'),d:s(P['G'+r])}; }
  var K=[], X=[], low=false;
  for(r=6;r<400;r++){ var b=s(H['B'+r]), c=s(H['C'+r]); if(/KPI 상세표/.test(b)){ low=true; continue; } if(!b||!c||b==='지표') continue;
    var ms=M.map(function(q){ return num(H,q+r,'홈페이지'); });
    if(low) X.push({name:b,item:c,months:ms}); else { var pl=plan[c]||{t:null,d:''}; K.push({name:c,target:pl.t,desc:/^미정/.test(pl.d)?'목표 미정':pl.d,months:ms}); } }
  if(!K.length||!X.length) throw new Error('[홈페이지] 시트의 내용을 읽지 못했습니다.');
  if(errs.length) throw new Error('엑셀에 오류가 난 칸이 있습니다: '+errs.slice(0,5).join(', ')+(errs.length>5?' 외 '+(errs.length-5)+'칸':''));
  if(!K.some(function(k){ return k.months.some(function(v){ return v!=null; }); })) throw new Error(H._nocalc?'엑셀 계산 결과가 저장되어 있지 않습니다. 엑셀에서 파일을 열어 저장한 뒤 다시 선택해 주십시오.':year+'년 실적이 아직 없습니다. '+year+'년 1월부터 올릴 수 있습니다.');
  var A=null; if(T){ A=[]; for(r=5;r<=1200;r++){ var dt=s(T['B'+r]); if(!/^\d{4}-\d\d-\d\d$/.test(dt)||+dt.slice(0,4)!==year) continue; A.push('BCDEFGHIJKLM'.split('').map(function(q){ var v=T[q+r]; return v==null||typeof v==='object'?'':v; })); } }
  return {year:year,kpis:K,detail:X,acts:A};
}
/* 미리보기: 선택한 엑셀을 이 화면에만 표시. 서버와 휴대폰에 저장하지 않음 */
var kuKeep=null;
function kuSample(){
  if(D.cached){ toast('자료를 불러온 뒤 이용할 수 있습니다.'); return; }
  fetch('kpi-sample.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(x){ if(D.preview) kuEnd(); x.sample=true; kuPreview(x); }).catch(function(){ toast('예시를 불러오지 못했습니다. 잠시 후 다시 눌러 주십시오.'); });
}
function kuPreview(d){
  kuKeep={kpi:D.kpi,activity:D.activity,notes:D.notes,year:D.info['KPI연도']}; D.preview=d.sample?'예시 화면':'미리보기'; D.info['KPI연도']=String(d.year);
  D.kpi=d.kpis.map(function(k){ var o={}; for(var q in k) o[q]=k[q]; o.detail=d.detail.filter(function(x){ return x.name===k.name; }).map(function(x){ var p=x.item.split('|'); return {group:p.length>1?p[0]:'',item:p[p.length-1],months:x.months,prev:null}; }); return o; });
  D.activity=(d.acts||[]).map(function(a){ return {date:a[0],type:a[1],sub:a[2],place:a[3],problem:a[4],action:a[5],owner:a[6],status:a[7],done:a[8],count:a[9]===''?null:a[9],saving:a[10]===''?null:a[10],photo:''}; });
  D.notes=(d.notes||[]).map(function(a){ return {month:a[0],name:a[1],why:a[2],plan:a[3],owner:a[4],due:a[5],status:a[6]}; });
  kpiMonth=null; kpiCat='all'; kxOpen=null; go('kpi'); window.scrollTo(0,0);
}
function kuEnd(){ if(D&&D.preview&&kuKeep){ D.kpi=kuKeep.kpi; D.activity=kuKeep.activity; D.notes=kuKeep.notes; D.info['KPI연도']=kuKeep.year; delete D.preview; kpiMonth=null; kpiCat='all'; kxOpen=null; } kuKeep=null; kuBar(); }
function kuBar(){ var b=$('kuPv'), on=!!(D&&D.preview); if(!on){ if(b) b.parentNode.removeChild(b); return; } if(b) return;
  b=document.createElement('div'); b.id='kuPv'; b.className='noprint'; b.innerHTML='<span><b>'+D.preview+'</b> '+(D.preview==='예시 화면'?'실제 실적이 아닌 임의 숫자입니다. ':'')+'저장되지 않으며 이 화면에서만 보입니다.</span><button type="button">끝내기</button>';
  b.querySelector('button').onclick=function(){ kuEnd(); go(route==='home'?'home':'kpi'); }; var m=$('main'); m.parentNode.insertBefore(b,m); }
function kuOpen(){
  if(D.preview){ kuEnd(); renderKpi(); }
  var m=modal('<h2>KPI 엑셀 올리기</h2><p class="kinfo">엑셀에서 저장한 KPI 파일을 선택하면 바뀌는 숫자를 먼저 보여 드립니다. 엑셀 파일은 저장되지 않습니다.</p><label class="btn full ghost" id="kuL"><input type="file" id="kuF" accept=".xlsx,.xlsm" hidden><span>파일 선택</span></label><button type="button" class="btn full ghost" id="kuS" style="margin-top:10px">예시 화면 보기 (임의 숫자)</button><div id="kuB"></div><button type="button" class="btn full ghost hidden" id="kuV" style="margin-top:10px">화면으로 미리보기 (저장 안 함)</button><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG" disabled>적용</button></div>',{locked:true,nofocus:true}), d=null, seq=0;
  var go1=function(){ var y=$('kuY'); $('hG').disabled=!d||(y&&!y.checked); $('kuV').classList.toggle('hidden',!d||d.form!==2); };
  $('kuV').onclick=function(){ var x=d; m.close(); setTimeout(function(){ kuPreview(x); },0); };
  $('kuS').onclick=function(){ m.close(); setTimeout(kuSample,0); };
  $('hX').onclick=m.close;
  $('kuF').onchange=function(){ var f=this.files[0], me=++seq; this.value=''; if(!f) return; $('kuS').classList.add('hidden'); d=null; go1(); $('hE').textContent=''; $('kuB').innerHTML='<p class="kinfo">읽는 중…</p>'; $('kuL').querySelector('span').textContent=f.name;
    new Response(f).arrayBuffer().then(function(b){ return readXlsx(b,KU_SHEETS); }).then(kuParse).then(function(x){ if(me!==seq||!$('kuB')) return; d=x; $('kuB').innerHTML=kuDiff(x); if($('kuY')) $('kuY').onchange=go1; go1(); })
      .catch(function(e){ if(me!==seq||!$('kuB')) return; console.error(e); $('kuB').innerHTML=''; $('hE').textContent=/[가-힣]/.test(e.message)?e.message:KU_BAD; }); };
  $('hG').onclick=function(){ var b=this, y=$('kuY'); b.disabled=true; $('kuF').disabled=true; b.textContent='적용 중…'; $('hE').textContent='';
    var fail=function(t){ b.textContent='적용'; $('kuF').disabled=false; go1(); $('hE').textContent=t; };
    d.confirmYear=!!(y&&y.checked);
    call('saveKpi',token,d).then(function(r){ if(!r.ok){ fail(r.message); return; }
      return call('getSiteData',token,'team').then(function(n){ if(n.ok){ D=compat(n); saveShell(); } }).catch(function(){}).then(function(){ kpiMonth=null; m.close(); toast(r.year+'년 KPI를 적용했습니다.'); if(route==='kpi') renderKpi(); }); })
      .catch(function(){ fail('적용하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.'); }); };
}
function kuDiff(d){
  var old=String(D.info['KPI연도']||''), ny=old!==String(d.year), by={}, f=function(v,u){ return v==null?'없음':fmtNum(v,u); }, L=[], gone=0; (D.kpi||[]).forEach(function(k){ by[k.name.trim()]=k; });
  var same=function(a,b){ return a==null||b==null?a==null&&b==null:Math.abs(a-b)<0.00006; };
  d.kpis.forEach(function(k){ var o=by[k.name], u=k.unit||(o?o.unit:''), ch=[]; if(!same(o?o.target:null,k.target)) ch.push('목표 '+f(o?o.target:null,u)+' → '+f(k.target,u));
    k.months.forEach(function(v,i){ var p=o&&!ny?o.months[i]:null; if(same(p,v)) return; if(v==null) gone++; ch.push((i+1)+'월 '+(ny?f(v,u):f(p,u)+' → '+f(v,u))); }); if(ch.length) L.push('<li><b>'+esc(k.name)+'</b><span>'+esc(ch.join(' · '))+'</span></li>'); });
  var dt=0, od={}; if(!ny) (D.kpi||[]).forEach(function(k){ (k.detail||[]).forEach(function(x){ od[k.name.trim()+'\n'+(x.group?x.group+'|':'')+x.item]=x.months; }); });
  d.detail.forEach(function(x){ var o=od[x.name+'\n'+x.item]; x.months.forEach(function(v,i){ if(!same(o?o[i]:null,v)) dt++; }); });
  var off=d.form===2?(D.kpi||[]).filter(function(k){ return !d.kpis.some(function(x){ return x.name===k.name.trim(); }); }).map(function(k){ return k.name.trim(); }):[];
  return (ny?'<div class="ku-w"><b>'+esc(old)+'년 KPI를 '+d.year+'년으로 바꿉니다.</b><p>앱에는 '+d.year+'년만 보입니다. '+esc(old)+'년 숫자는 구글 시트에 따로 보관됩니다.</p><label><input type="checkbox" id="kuY"> 확인했습니다</label></div>':'')+
    (off.length?'<div class="ku-w"><b>지표가 새 엑셀 틀로 바뀝니다. ('+(D.kpi||[]).length+'개 → '+d.kpis.length+'개)</b><p>빠지는 지표: '+esc(off.join(', '))+'</p></div>':'')+
    (d.empty?'<div class="ku-w"><b>아직 실적이 없어 지표와 목표만 적용됩니다.</b><p>기록을 입력한 엑셀을 다시 올리면 실적이 표시됩니다.</p></div>':'')+
    (gone?'<div class="ku-w"><b>지금 앱에 있는 숫자 '+gone+'개가 없어집니다.</b><p>예전에 저장한 엑셀 파일이 아닌지 확인해 주십시오.</p></div>':'')+
    '<div class="ku-h">'+d.year+'년'+(ny?' 숫자':' 바뀌는 숫자')+'</div>'+(L.length?'<ul class="ku-l">'+L.join('')+'</ul>':'<p class="kinfo">'+(dt?'지표 숫자는 그대로입니다.':'바뀐 숫자가 없습니다.')+'</p>')+
    '<p class="kinfo">상세표 '+(dt?dt+'칸 변경':'변경 없음')+(d.acts?' · 활동 기록 '+d.acts.length+'건':'')+(d.notes&&d.notes.length?' · 의견과 대책 '+d.notes.length+'건':'')+'</p>';
}

/* =====================================================================
   KPI 엑셀에 채우기 (관리자): 앱의 현장 등록 기록을 엑셀의 빈칸에 넣은 새 파일을 만듦
   · 잠재위험·3정5S는 조치까지 끝난 건만, 오불출·납입이상은 발생한 건을 모두 넣고 조치가 끝나면 다음에 이어서 채움
   · 파일은 이 화면 안에서만 다루고 서버로 보내지 않음. 원본 파일은 바뀌지 않음
   · [잠재위험]·[3정5S]·[오불출·납입이상] 시트의 빈 양식(10줄)만 채우고 나머지 시트·그래프·사진은 원본 조각을 그대로 옮김
   · [재고실사]는 끝난 실사의 품번 수와 불일치 품번을 넣음 (전산 수량은 서버가 관리자에게만 보냄)
   · 인쇄되지 않는 K열(재고실사는 M열)에 앱 등록번호를 남겨 같은 기록이 두 번 들어가지 않게 함
   ===================================================================== */
var KF_NS='http://schemas.openxmlformats.org/', KF_R=KF_NS+'officeDocument/2006/relationships', KF_X=KF_NS+'drawingml/2006/spreadsheetDrawing', KF_P=KF_NS+'package/2006/relationships', KF_T=KF_NS+'package/2006/content-types';
function kfTags(d,n){ return d?[].slice.call(d.getElementsByTagNameNS('*',n)):[]; }
function kfPath(base,t){ if(t.charAt(0)==='/') return t.slice(1); var a=base.split('/').slice(0,-1); t.split('/').forEach(function(q){ if(q==='..') a.pop(); else if(q!=='.') a.push(q); }); return a.join('/'); }
function kfRels(p){ var i=p.lastIndexOf('/'); return p.slice(0,i+1)+'_rels/'+p.slice(i+1)+'.rels'; }
function kfMark(x){ return '앱 '+x.id+' · '+x.at; }
/* 파일 살펴보기: 시트마다 빈 양식과 이미 넣은 기록을 찾고, 무엇을 넣을지 정함 */
function kfOpen(buf){
  var Z; try{ Z=zipOpen(buf); }catch(e){ return Promise.reject(e); }
  return Promise.all([Z.xml('xl/workbook.xml'),Z.xml('xl/_rels/workbook.xml.rels'),Z.xml('xl/sharedStrings.xml'),Z.xml('[Content_Types].xml')]).then(function(r){
    if(!r[0]||!r[1]||!r[3]) throw new Error(KU_BAD);
    var rel={}, W={Z:Z,wb:r[0],ct:r[3],S:{}}, ss=kfTags(r[2],'si').map(kfText);
    kfTags(r[1],'Relationship').forEach(function(x){ rel[x.getAttribute('Id')]=kfPath('xl/workbook.xml',x.getAttribute('Target')); });
    var P={}; kfTags(r[0],'sheet').forEach(function(x){ P[x.getAttribute('name')]=rel[x.getAttributeNS(KF_R,'id')||x.getAttribute('r:id')]; });
    if(!P[HZN.H]||!P[HZN.S]||!P[HZN.M]||!P['설정']) throw new Error('[잠재위험], [3정5S], [오불출·납입이상], [설정] 시트가 있는 KPI 엑셀을 선택해 주십시오.');
    var one=function(n){ return Z.xml(P[n]).then(function(d){ var C={}, R={}; if(!d) throw new Error(KU_BAD); kfTags(d,'row').forEach(function(x){ R[x.getAttribute('r')]=x; }); kfTags(d,'c').forEach(function(c){ C[c.getAttribute('r')]=c; });
      var val=function(a){ var c=C[a]; if(!c) return ''; var t=c.getAttribute('t'), v=kfTags(c,'v')[0]; return t==='inlineStr'?kfText(c):!v?'':t==='s'?ss[+v.textContent]||'':v.textContent; };
      return {path:P[n],doc:d,C:C,R:R,val:val}; }); };
    return Promise.all([one(HZN.H),one(HZN.S),one('설정'),one(HZN.M),P['재고실사']?one('재고실사'):null]).then(function(q){
      W.K=q[4]; W.S.H=q[0]; W.S.S=q[1]; W.S.M=q[3]; W.set=q[2]; W.year=+q[2].val('C5'); if(!(W.year>=2020&&W.year<=2100)) throw new Error('[설정] 시트의 연도(C5)를 확인해 주십시오.');
      W.places=[]; for(var i=12;i<=23;i++) if(q[2].val('E'+i).trim()) W.places.push(q[2].val('E'+i).trim());
      return Promise.all(['H','S','M'].map(function(t){ return kfDraw(W,W.S[t]); })); }).then(function(){ return W; });
  });
}
function kfText(el){ return kfTags(el,'t').filter(function(t){ return t.parentNode.localName!=='rPh'; }).map(function(t){ return t.textContent; }).join(''); }
/* 시트에 이미 있는 그림: 직접 넣은 사진이 있는 칸은 건드리지 않음 */
function kfDraw(W,S){
  var el=kfTags(S.doc,'drawing')[0], rp=kfRels(S.path); S.pics=[];
  return W.Z.xml(rp).then(function(d){ S.rels=d; if(!el) return; var id=el.getAttributeNS(KF_R,'id'), x=kfTags(d,'Relationship').filter(function(q){ return q.getAttribute('Id')===id; })[0]; if(!x) throw new Error(KU_BAD); S.dpath=kfPath(S.path,x.getAttribute('Target'));
    return Promise.all([W.Z.xml(S.dpath),W.Z.xml(kfRels(S.dpath))]).then(function(q){ if(!q[0]) throw new Error(KU_BAD); S.ddoc=q[0]; S.drels=q[1]; kfTags(q[0],'from').forEach(function(f){ S.pics.push([+kfTags(f,'row')[0].textContent+1,+kfTags(f,'col')[0].textContent]); }); }); });
}
function kfPlan(W,items){
  W.add={H:[],S:[],M:[]}; W.upd=0; W.had=0; W.full=0; W.wait=0; W.other=0;
  ['H','S','M'].forEach(function(t){ var S=W.S[t], v=S.val, free=[], marks={}, same={}, n=0;
    for(var r=5;r<3000&&v('B'+r).trim()==='번호'&&v('B'+(r+2)).trim()==='제목';r+=10){ n++;
      var used='CDEFGHI'.split('').some(function(c){ return v(c+(r+1)).trim(); })||['C'+(r+2),'B'+(r+6),'F'+(r+6),'C'+(r+7),'G'+(r+7),'C'+(r+8)].concat(t==='H'?['D'+(r+7),'H'+(r+7)]:[]).some(function(a){ return v(a).trim(); })||S.pics.some(function(p){ return p[0]>=r&&p[0]<r+10; });
      if(!used) free.push(r); else { marks[v('K'+(r+1))]=r; same[Math.floor(+v('C'+(r+1)))+'|'+v('C'+(r+2)).trim()]=r; } }
    if(!n) throw new Error('['+HZN[t]+'] 시트의 양식이 다릅니다. 줄을 추가하거나 지우지 않은 KPI 엑셀을 선택해 주십시오.');
    items.filter(function(x){ return (x.type||'H')===t; }).sort(function(a,b){ return a.at<b.at?-1:a.at>b.at?1:+a.id-+b.id; }).forEach(function(x){
      if(+x.at.slice(0,4)!==W.year){ W.other++; return; } if(!x.done&&t!=='M'){ W.wait++; return; }
      var at=marks[kfMark(x)];
      if(at&&t==='M'&&x.done&&v('G'+(at+1)).trim()!=='완료'){ var y={}; for(var k in x) y[k]=x[k]; y.n=0; W.add[t].push({x:y,r:at,up:true,noPic:S.pics.some(function(p){ return p[0]>=at&&p[0]<at+10&&p[1]>=5; })}); if(W.add[t][W.add[t].length-1].noPic) y.dn=0; W.upd++; return; }   // 지난번에 넣은 건의 조치가 끝남
      if(at||same[xDay(x.at)+'|'+hzTexts(x).title.trim()]){ W.had++; return; }
      if(!free.length){ W.full++; return; } W.add[t].push({x:x,r:free.shift()}); }); });
}
/* 끝난 실사에서 KPI 숫자 뽑기. 실사일은 마지막으로 수량을 입력한 날 */
function kfCount(r){
  var c=r.cur, G=stkGroups(r.items,c), t=stkStats(G), ppl={}, day='';
  if(!t.done||r.items.every(function(x){ return /^SAMPLE-/.test(x.p)&&/연습/.test(x.nm); })) return null;   // 연습용 실사는 넣지 않음
  G.forEach(function(g){ if(g.done) g.rows.forEach(function(x){ if(x.who) ppl[x.who]=1; if(/^\d{4}-\d\d-\d\d/.test(x.at)&&x.at>day) day=x.at; }); });
  day=(day||c.end||c.start).slice(0,10);
  return {id:c.id,title:c.title,start:c.start,day:day,n:t.done,ok:t.ok+t.loc,todo:t.all-t.done,rate:t.rate,ppl:Object.keys(ppl).length,bad:G.filter(function(g){ return g.done&&g.res==='diff'; }).map(function(g){
    var L=c.mode==='loc'?g.rows.filter(function(x){ return r6((x.qty||0)-(x.sys||0))!==0; }):g.rows, loc=L.map(function(x){ return x.loc; }).filter(Boolean);
    return {p:g.p,loc:loc.length?loc[0]+(loc.length>1?' 외 '+(loc.length-1)+'곳':''):'',sys:g.sys,qty:g.qty,note:[g.prev!=null?'다시 세어 확인함 (이전 '+n0(g.prev)+'개)':'',g.memo].filter(Boolean).join(' / ')}; })};
}
function kfStkMark(x){ return '앱 실사 '+x.id+' · '+x.start; }
/* 엑셀 연도의 끝난 실사 결과를 받음. 이미 넣은 실사는 다시 받지 않음 */
function kfStocks(W){
  if(!W.K||!stkAdmin()) return Promise.resolve([]);
  if(W.K.val('B5').trim()!=='월'||W.K.val('B21').trim()!=='번호'||W.K.val('D21').trim()!=='품번') return Promise.reject(new Error('[재고실사] 시트의 양식이 다릅니다. 줄을 추가하거나 지우지 않은 KPI 엑셀을 선택해 주십시오.'));
  return call('getStock',token,'').then(function(r){ if(!r.ok) throw new Error(r.message); var had={}, q=Promise.resolve(), out=[]; W.running=!!r.cur; for(var i=6;i<=17;i++) had[W.K.val('M'+i)]=1;
    (r.past||[]).filter(function(x){ return !had[kfStkMark(x)]&&(+x.start.slice(0,4)===W.year||+x.end.slice(0,4)===W.year); }).forEach(function(x){ q=q.then(function(){ return call('getStockResult',token,x.id); }).then(function(z){ if(!z.ok) throw new Error(z.message); var c=kfCount(z); if(c) out.push(c); }); });
    return q.then(function(){ return out; }); });
}
/* 달마다 실사 하나. 같은 달에 여러 번이면 고른 것(처음에는 가장 최근)을 넣음 */
function kfStkPlan(W,L,pick){
  var v=W.K&&W.K.val, by={}, r=22, free=[]; W.stk=[]; W.stkBy=by; W.stkHad=[]; W.stkCut=0; if(!v) return;
  L.filter(function(x){ return +x.day.slice(0,4)===W.year; }).sort(function(a,b){ return a.day<b.day?1:a.day>b.day?-1:+b.id-+a.id; }).forEach(function(x){ var m=+x.day.slice(5,7); (by[m]=by[m]||[]).push(x); });
  for(;W.K.R[r]&&v('B'+r).trim();r++) if(!'CDEFGIJK'.split('').some(function(c){ return v(c+r).trim(); })) free.push(r);
  Object.keys(by).map(Number).sort(function(a,b){ return a-b; }).forEach(function(m){ if('CDEFK'.split('').some(function(c){ return v(c+(m+5)).trim(); })){ W.stkHad.push(m); delete by[m]; return; }
    var x=by[m].filter(function(q){ return q.id===pick[m]; })[0]||by[m][0], rows=free.splice(0,x.bad.length); W.stkCut+=x.bad.length-rows.length; W.stk.push({m:m,x:x,rows:rows}); });
}
function kfStkPut(W){
  var S=W.K, set=function(a,v){ kfSet(S,a,v); };
  W.stk.forEach(function(q){ var x=q.x, r=q.m+5; set('C'+r,xDay(x.day)); set('D'+r,x.ppl+'명'); set('E'+r,x.n); set('F'+r,x.ok); set('K'+r,x.todo?'미실사 '+x.todo+'품번':''); set('M'+r,kfStkMark(x));
    q.rows.forEach(function(n,i){ var b=x.bad[i]; set('C'+n,q.m); set('D'+n,b.p); set('E'+n,b.loc); set('F'+n,b.sys); set('G'+n,b.qty); set('I'+n,'원인 확인 중'); set('J'+n,b.note); }); });
  var dim=kfTags(S.doc,'dimension')[0]; if(dim) dim.setAttribute('ref',dim.getAttribute('ref').replace(/:[A-L](\d+)$/,':M$1'));
}
/* 칸에 값 넣기: 칸의 서식(s)은 그대로 둠 */
function kfSet(S,a,v){
  var c=S.C[a], ns=S.doc.documentElement.namespaceURI, mk=function(n){ return S.doc.createElementNS(ns,(S.doc.documentElement.prefix?S.doc.documentElement.prefix+':':'')+n); };
  if(!c){ var rn=a.replace(/\D/g,''), row=S.R[rn], col=function(q){ q=q.replace(/\d/g,''); return q.length*100+q.charCodeAt(q.length-1); }; if(!row) throw new Error(KU_BAD); c=S.C[a]=mk('c'); c.setAttribute('r',a); var nx=kfTags(row,'c').filter(function(q){ return col(q.getAttribute('r'))>col(a); })[0]||null; row.insertBefore(c,nx); row.removeAttribute('spans'); }
  while(c.firstChild) c.removeChild(c.firstChild); c.removeAttribute('t'); if(v==null||v==='') return;
  if(typeof v==='number'){ var n=mk('v'); n.textContent=v; c.appendChild(n); return; }
  c.setAttribute('t','inlineStr'); var is=mk('is'), t=mk('t'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve'); t.textContent=String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,''); is.appendChild(t); c.appendChild(is);
}
function kfBuild(W,pics){
  var Z=W.Z, out={}, ct=W.ct.documentElement, dn=1, mn=1, ser=function(d){ return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(d.documentElement); };
  var relDoc=function(){ return new DOMParser().parseFromString('<Relationships xmlns="'+KF_P+'"/>','application/xml'); }, addRel=function(d,type,target){ var used={}, i=1; kfTags(d,'Relationship').forEach(function(x){ used[x.getAttribute('Id')]=1; }); while(used['rId'+i]) i++; var x=d.createElementNS(KF_P,'Relationship'); x.setAttribute('Id','rId'+i); x.setAttribute('Type',KF_R+'/'+type); x.setAttribute('Target',target); d.documentElement.appendChild(x); return 'rId'+i; };
  ['H','S','M'].forEach(function(t){ var S=W.S[t], A=W.add[t], xml='', top=1; if(!A.length) return;
    var hasPic=A.some(function(q){ return q.x.n+q.x.dn>0; });
    if(hasPic&&!S.ddoc){ while(Z.F['xl/drawings/drawing'+dn+'.xml']||out['xl/drawings/drawing'+dn+'.xml']) dn++; S.dpath='xl/drawings/drawing'+dn+'.xml'; out[S.dpath]=''; S.ddoc=new DOMParser().parseFromString('<xdr:wsDr xmlns:xdr="'+KF_X+'" xmlns:a="'+KF_NS+'drawingml/2006/main"/>','application/xml');
      S.rels=S.rels||relDoc(); var id=addRel(S.rels,'drawing','/'+S.dpath), root=S.doc.documentElement, el=S.doc.createElementNS(root.namespaceURI,(root.prefix?root.prefix+':':'')+'drawing'); el.setAttributeNS(KF_R,'r:id',id);
      var after=['legacyDrawing','legacyDrawingHF','drawingHF','picture','oleObjects','controls','webPublishItems','tableParts','extLst'], nx=[].slice.call(root.childNodes).filter(function(q){ return after.indexOf(q.localName)>=0; })[0]||null; root.insertBefore(el,nx);
      var ov=W.ct.createElementNS(KF_T,'Override'); ov.setAttribute('PartName','/'+S.dpath); ov.setAttribute('ContentType','application/vnd.openxmlformats-officedocument.drawing+xml'); ct.appendChild(ov); out[kfRels(S.path)]=ser(S.rels); }
    if(hasPic){ S.drels=S.drels||relDoc(); kfTags(S.ddoc,'cNvPr').forEach(function(q){ top=Math.max(top,+q.getAttribute('id')||0); }); }
    var reg=function(p){ while(Z.F['xl/media/app'+mn+'.jpeg']||out['xl/media/app'+mn+'.jpeg']) mn++; var f='xl/media/app'+mn+'.jpeg'; out[f]=p.b; return [++top,addRel(S.drels,'image','/'+f)]; };
    A.forEach(function(q){ var x=q.x, r=q.r, w=hzTexts(x), set=function(a,v){ kfSet(S,a,v); }, pl=x.area==='LOC'?'물류창고':x.area; if(W.places.length&&W.places.indexOf(pl)<0&&W.places.indexOf('기타')>=0) pl='기타';
      var two=HZX[t].v?HZX[t].v(x):null, fin=function(){ set('F'+(r+1),x.dwho); set('G'+(r+1),'완료'); set('H'+(r+1),xDay(x.dat)); };
      if(q.up){ fin(); if(!S.val('F'+(r+6)).trim()) set('F'+(r+6),x.action); if(!S.val('G'+(r+7)).trim()) set('G'+(r+7),two[1]); var o={}; for(var k in x) o[k]=x[k]; o.why=''; if(S.val('B'+(r+6)).trim()===hzTexts(o).body.trim()) set('B'+(r+6),w.body); }   // 엑셀에서 직접 고친 글은 그대로 둠
      else { set('C'+(r+1),xDay(x.at)); set('D'+(r+1),pl); set('E'+(r+1),t==='M'?x.kind:x.who); if(x.done) fin(); else set('G'+(r+1),'진행 중'); set('K'+(r+1),kfMark(x)); set('C'+(r+2),w.title); set('B'+(r+6),w.body); set('F'+(r+6),x.action); if(two){ set('C'+(r+7),two[0]); set('G'+(r+7),two[1]); } }
      var row=S.R[r+6], h=hzRowH(w.body,x.action); if(+row.getAttribute('ht')<h){ row.setAttribute('ht',h); row.setAttribute('customHeight','1'); }
      [0,1].forEach(function(k){ if(!(k?x.dn:x.n)) return; set((k?'F':'B')+(r+4),null); xml+=hzPut(pics,x,k,k?5:1,r+4,reg).xml; }); });
    if(xml){ var tmp=new DOMParser().parseFromString('<w xmlns:xdr="'+KF_X+'" xmlns:a="'+KF_NS+'drawingml/2006/main" xmlns:r="'+KF_R+'">'+xml+'</w>','application/xml'); [].slice.call(tmp.documentElement.childNodes).forEach(function(q){ S.ddoc.documentElement.appendChild(S.ddoc.importNode(q,true)); }); out[S.dpath]=ser(S.ddoc); out[kfRels(S.dpath)]=ser(S.drels); }
    var dim=kfTags(S.doc,'dimension')[0]; if(dim) dim.setAttribute('ref',dim.getAttribute('ref').replace(/:[A-J](\d+)$/,':K$1')); out[S.path]=ser(S.doc); });
  if(W.stk.length){ kfStkPut(W); out[W.K.path]=ser(W.K.doc); }
  if(!kfTags(W.ct,'Default').some(function(q){ return q.getAttribute('Extension').toLowerCase()==='jpeg'; })){ var df=W.ct.createElementNS(KF_T,'Default'); df.setAttribute('Extension','jpeg'); df.setAttribute('ContentType','image/jpeg'); ct.insertBefore(df,ct.firstChild); }
  out['[Content_Types].xml']=ser(W.ct);
  /* 엑셀이 열 때 전부 다시 계산하게 하고, 열어서 저장하기 전에는 [KPI 엑셀 올리기]가 예전 숫자를 읽지 않도록 기준 월의 계산값을 비움 */
  var wr=W.wb.documentElement, cp=kfTags(W.wb,'calcPr')[0]; if(!cp){ cp=W.wb.createElementNS(wr.namespaceURI,(wr.prefix?wr.prefix+':':'')+'calcPr'); var bf=['definedNames','externalReferences','functionGroups','sheets'].map(function(n){ return kfTags(W.wb,n)[0]; }).filter(Boolean)[0]; wr.insertBefore(cp,bf.nextSibling); } cp.setAttribute('fullCalcOnLoad','1'); out['xl/workbook.xml']=ser(W.wb);
  var c7=W.set.C.C7; if(c7&&kfTags(c7,'f').length){ kfTags(c7,'v').forEach(function(v){ c7.removeChild(v); }); c7.removeAttribute('t'); out[W.set.path]=ser(W.set.doc); }
  var names=Object.keys(Z.F).filter(function(n){ return !/\/$/.test(n); }); Object.keys(out).forEach(function(n){ if(names.indexOf(n)<0) names.push(n); });
  return Promise.all(names.map(function(n){ if(!(n in out)){ var f=Z.F[n]; return [n,Z.raw(n),{m:f.m,c:f.c,u:f.u}]; } if(typeof out[n]!=='string'||typeof CompressionStream==='undefined') return [n,out[n]];
    var d=new TextEncoder().encode(out[n]); return new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function(a){ return [n,new Uint8Array(a),{m:8,c:crc32(d),u:d.length}]; }); })).then(function(L){ return new Blob([zipStore(L)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); });
}
function crc32(d){ var c=0xFFFFFFFF; for(var i=0;i<d.length;i++){ c^=d[i]; for(var k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; } return (c^0xFFFFFFFF)>>>0; }
function kfForm(){
  if(D.preview){ kuEnd(); renderKpi(); }
  var m=modal('<h2>KPI 엑셀 채우기</h2><p class="kinfo">현장 등록 기록과 재고실사 결과를 KPI 엑셀의 빈칸에 넣어 새 파일로 드립니다. 원본 파일은 바뀌지 않습니다.</p><label class="btn full ghost" id="kfL"><input type="file" id="kfF" accept=".xlsx" hidden><span>파일 선택</span></label><div id="kfB"></div>'+
    '<div class="xprog hidden" id="hPr"><div><i id="hBar"></i></div><span id="hPt"></span></div><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG" disabled>채운 파일 내려받기</button></div>',{locked:true,nofocus:true}), stop=false, seq=0, buf=null, W=null, items=null, stocks=[], pick={}, name='', pics={};
  var plan=function(w){ kfPlan(w,items); kfStkPlan(w,stocks,pick); return w; }, show=function(){ $('kfB').innerHTML=kfInfo(W); $('hG').disabled=!(W.add.H.length+W.add.S.length+W.add.M.length+W.stk.length); $('kfB').querySelectorAll('[data-km]').forEach(function(e){ e.onchange=function(){ pick[e.dataset.km]=e.value; plan(W); show(); }; }); };
  var fail=function(e){ console.error(e); $('hE').textContent=/[가-힣]/.test(e.message)?e.message:KU_BAD; };
  $('hX').onclick=function(){ stop=true; m.close(); };
  $('kfF').onchange=function(){ var f=this.files[0], me=++seq; this.value=''; if(!f) return; W=null; pick={}; name=f.name; $('hG').disabled=true; $('hE').textContent=''; $('kfB').innerHTML='<p class="kinfo">읽는 중…</p>'; $('kfL').querySelector('span').textContent=f.name;
    Promise.all([new Response(f).arrayBuffer(),call('getHazards',token)]).then(function(r){ if(!r[1].ok) throw new Error(r[1].message); var b=r[0], L=r[1].items; return kfOpen(b).then(function(w){ return kfStocks(w).then(function(k){ if(stop||me!==seq) return; buf=b; items=L; stocks=k; W=plan(w); show(); }); }); })
      .catch(function(e){ if(stop||me!==seq) return; $('kfB').innerHTML=''; if(e instanceof TypeError||!/[가-힣]/.test(e.message||'')) e=new Error(navigator.onLine===false?'인터넷 연결을 확인해 주십시오.':'파일이나 앱 기록을 읽지 못했습니다. 인터넷 연결과 파일을 확인하고 다시 선택해 주십시오.'); fail(e); }); };
  $('hG').onclick=function(){ var btn=this, L=W.add.H.concat(W.add.S,W.add.M).map(function(q){ return q.x; }), cnt=L.length, sk=W.stk.length, sels=$('kfB').querySelectorAll('select'); btn.disabled=$('kfF').disabled=true; sels.forEach(function(e){ e.disabled=true; }); $('hE').textContent=''; $('hPr').classList.remove('hidden');
    hzPull(L,pics,function(a,n){ $('hBar').style.width=(n?Math.round(a/n*100):100)+'%'; $('hPt').textContent='사진 '+a+' / '+n; },function(){ return stop; }).then(function(z){ if(stop) return; if(z.bad) throw new Error('사진 '+z.bad+'장을 불러오지 못해 파일을 만들지 않았습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.');
      return kfOpen(buf).then(function(w){ return kfBuild(plan(w),pics); }).then(function(b){ if(stop) return; var d=ymd(new Date());
        saveBlob({blob:b,name:name.replace(/\.xlsx$/i,'').replace(/_앱 기록 \d{4}-\d\d-\d\d( \(\d+\))?$/,'')+'_앱 기록 '+d+'.xlsx'}); $('kfL').classList.add('hidden'); $('hPr').classList.add('hidden'); btn.classList.add('hidden'); m.el.querySelector('.kinfo').classList.add('hidden');
        $('kfB').innerHTML='<div class="ku-h">'+[cnt?'현장 등록 '+cnt+'건':'',sk?'재고실사 '+sk+'건':''].filter(Boolean).join(', ')+'을 넣은 파일을 내려받았습니다.</div><ol class="kf-o"><li>내려받은 파일을 열고 위쪽에 <b>편집 사용</b>이 보이면 누릅니다.</li>'+(cnt?'<li>사진과 내용을 보고 맞으면 <b>증빙 확인</b>을 선택합니다. 잠재위험과 3정5S는 선택한 건만 집계됩니다.</li>':'')+(sk?'<li>[재고실사] 시트에서 불일치 품번의 <b>원인</b>과 <b>조치</b>를 적습니다.</li>':'')+'<li>저장한 뒤 <b>KPI 엑셀 올리기</b>로 올립니다. 다음 달에는 이 파일을 선택합니다.</li></ol>'; }); })
      .catch(function(e){ if(stop) return; btn.disabled=$('kfF').disabled=false; sels.forEach(function(e){ e.disabled=false; }); $('hPr').classList.add('hidden'); fail(/[가-힣]/.test(e.message||'')?e:new Error('파일을 만들지 못했습니다. 다시 눌러 주십시오.')); }); };
}
function kfInfo(W){
  var h=''; ['H','S','M'].forEach(function(t){ var A=W.add[t].filter(function(q){ return !q.up; }), up=W.add[t].length-A.length, by={}; A.forEach(function(q){ var k=+q.x.at.slice(5,7); by[k]=(by[k]||0)+1; });
    h+='<li><b>'+HZN[t]+' '+A.length+'건</b><span>'+(Object.keys(by).map(function(k){ return k+'월 '+by[k]+'건'; }).concat(up?['지난번에 넣은 '+up+'건에 조치 결과 추가']:[]).join(' · ')||'새로 넣을 기록이 없습니다.')+'</span></li>'; });
  if(W.K&&stkAdmin()){ h+='<li><b>재고실사 '+W.stk.length+'건</b>'+(W.stk.map(function(q){ var x=q.x, L=W.stkBy[q.m]; return '<span>'+q.m+'월 · 일치율 '+pct1(x.rate)+' · 불일치 '+x.bad.length+'품번'+(x.todo?' · 미실사 '+x.todo+'품번':'')+'</span>'+(L.length>1?'<label class="kf-p">'+q.m+'월에 끝난 실사가 '+L.length+'건입니다. 넣을 실사를 선택해 주십시오.<select class="inp" data-km="'+q.m+'">'+L.map(function(y){ return '<option value="'+esc(y.id)+'"'+(y===x?' selected':'')+'>'+esc(y.title+' ('+y.day.slice(5).replace('-','/')+', '+n0(y.n)+'품번)')+'</option>'; }).join('')+'</select></label>':''); }).join('')||'<span>새로 넣을 결과가 없습니다.</span>')+(W.stkHad.length?'<span>'+W.stkHad.join(', ')+'월은 엑셀에 이미 적혀 있어 넣지 않습니다.</span>':'')+(W.running?'<span>진행 중인 실사는 종료한 뒤 넣을 수 있습니다.</span>':'')+'</li>'; }
  var full=W.full, no=[W.had?'이미 엑셀에 있는 기록 '+W.had+'건':'',W.wait?'조치가 끝나지 않은 기록 '+W.wait+'건':'',W.other?W.year+'년이 아닌 기록 '+W.other+'건':''].filter(Boolean);
  return '<div class="ku-h">'+W.year+'년 엑셀에 새로 넣을 기록</div><ul class="ku-l">'+h+'</ul>'+(no.length?'<p class="kinfo">넣지 않음: '+no.join(', ')+'</p>':'')+(full?'<div class="ku-w"><b>빈칸이 모자라 '+full+'건을 넣지 못합니다.</b><p>엑셀에서 쓰지 않는 칸을 비운 뒤 다시 선택해 주십시오.</p></div>':'')+(W.stkCut?'<div class="ku-w"><b>불일치 품번 '+W.stkCut+'개는 목록 칸이 모자라 넣지 못합니다.</b><p>일치율은 맞게 계산됩니다. 나머지 품번은 실사 결과에서 확인해 주십시오.</p></div>':'');
}

/* =====================================================================
   지게차 작업 전 점검 (현장 앱): 하루에 한 대당 한 번. 점검일·시각·점검자는 서버가 기록
   · 이상이 있으면 내용과 사진을 받음 → 관리자가 확인하고 수리 방법을 정함(수리 중) → 수리 완료 등록
   · 월별 기록은 지게차 한 대에 A4 한 장짜리 점검표 엑셀로 내려받음 (관리자)
   ===================================================================== */
var fk=null, fkTab='today', fkYm='', fkDraft={}, fkSeq=0;
var FKR={'정상':['ok','정상'],'이상':['df','이상'],'미사용':['un','사용 안 함']};
function fkBad(x){ return x.fix==='조치 필요'||x.fix==='수리 중'; }
function fkFix(x){ return x.fix==='완료'?'수리 완료':x.fix==='수리 중'?'수리 중':'확인 필요'; }
function fkOn(f,day){ return fk.list.filter(function(x){ return x.fork===f.id&&x.day===day; })[0]; }
function renderFork(){ if(fk&&!(fkTab==='today'&&fk.day!==ymd(new Date()))) fkDraw(); else $('main').innerHTML='<div class="page-h"><h1>지게차 점검</h1></div><div class="card empty">불러오는 중…</div>'; fkLoad(); }
function fkLoad(){
  var q=++fkSeq;
  return call('getForks',token,fkTab==='month'?fkYm:'').then(function(r){ if(!D||q!==fkSeq) return; if(!r.ok){ toast(r.message); return; } fk=r; fkYm=r.ym; D.fork=r.today; bgMerge('fork'); fkBadge(); if(route==='fork') fkDraw(); })
    .catch(function(){ if(route!=='fork'||q!==fkSeq) return; if(!fk) $('main').innerHTML='<div class="page-h"><h1>지게차 점검</h1></div><div class="card empty">불러오지 못했습니다. 인터넷 연결을 확인해 주십시오.</div>'; else toast('인터넷 연결을 확인해 주십시오.'); });
}
/* 관리자에게만: 아직 확인하지 않은 이상 건수를 메뉴에 표시 */
function fkBadge(){ var n=D&&can('users')&&D.fork&&D.fork.wait||0; document.querySelectorAll('[data-r=fork]').forEach(function(a){ var e=a.querySelector('.nb'); if(e) e.remove(); if(n) a.insertAdjacentHTML('beforeend','<em class="nb">'+n+'</em>'); }); }
function fkDraw(){
  var h='<div class="page-h"><h1>지게차 점검</h1></div>', adm=can('users');
  if(!fk.forks.length&&!fk.list.length){
    $('main').innerHTML=h+'<div class="card empty">'+(adm?'점검할 지게차를 먼저 등록해 주십시오.<br><button class="btn" id="fkNew" style="margin-top:14px">지게차 등록</button>':'등록된 지게차가 없습니다. 관리자에게 문의해 주십시오.')+'</div>';
    if($('fkNew')) $('fkNew').onclick=function(){ fkEdit(); }; return;
  }
  h+='<div class="ktabs seg fk-t"><button data-ft="today" class="'+(fkTab==='today'?'on':'')+'">오늘 점검</button><button data-ft="month" class="'+(fkTab==='month'?'on':'')+'">월별 기록</button></div>'+(fkTab==='today'?fkToday(adm):fkMonth());
  $('main').innerHTML=h;
  document.querySelectorAll('[data-ft]').forEach(function(b){ b.onclick=function(){ if(fkTab===b.dataset.ft) return; fkTab=b.dataset.ft; fkYm=ymd(new Date()).slice(0,7); fkDraw(); fkLoad(); }; });
  document.querySelectorAll('[data-fk]').forEach(function(b){ b.onclick=function(){ var f=fk.forks.filter(function(x){ return x.id===b.dataset.fk; })[0], x=fkOn(f,fk.day); if(x) fkView(x); else fkForm(f); }; });
  document.querySelectorAll('[data-fv]').forEach(function(b){ b.onclick=function(){ fkView(fk.list.filter(function(x){ return x.id===b.dataset.fv; })[0]); }; });
  if($('fkSet')) $('fkSet').onclick=fkManage;
  if($('fkX')) $('fkX').onclick=function(){ var btn=this, t=btn.textContent, ym=fk.ym;
    /* 방금 등록한 점검은 임시 번호라 서명·사진이 빠지므로, 받기 직전에 목록을 새로 읽음 */
    if(bgJ.some(function(j){ return j.fn==='addForkCheck'; })){ toast('등록 중인 점검이 있습니다. 저장이 끝난 뒤 다시 눌러 주십시오.'); return; }
    var m=modal('<h2>점검표 엑셀 받기</h2><p class="kinfo">'+(+ym.slice(5))+'월 점검표입니다. 서명은 모두 들어갑니다. 사진을 빼고 받아도 앱에는 그대로 남아 있습니다.</p><div class="acts"><button class="btn ghost" id="fkX1">사진 포함</button><button class="btn" id="fkX0">사진 없이</button></div>');
    $('fkX0').onclick=function(){ m.close(); run(false); }; $('fkX1').onclick=function(){ m.close(); run(true); };
    var run=function(pic){ btn.disabled=true; btn.textContent='준비 중'; var end=function(){ btn.disabled=false; btn.textContent=t; };
    call('getForks',token,ym).then(function(r){ if(!r.ok) throw new Error(r.message); fk=r; fkX(pic?r:Object.assign({},r,{list:r.list.map(function(k){ return Object.assign({},k,{n:0,fn:0}); })}),btn,end); }).catch(function(e){ console.error(e); end(); toast('엑셀을 만들지 못했습니다. 다시 시도해 주십시오.'); }); }; };
  document.querySelectorAll('[data-fm]').forEach(function(b){ b.onclick=function(){ var d=new Date(+fkYm.slice(0,4),+fkYm.slice(5,7)-1+(+b.dataset.fm),1); fkYm=ymd(d).slice(0,7); $('fkMt').innerHTML='<div class="empty">불러오는 중…</div>'; $('fkYm').textContent=fkYm.slice(0,4)+'년 '+(+fkYm.slice(5))+'월'; fkLoad(); }; });
}
function fkX(K,btn,end){ var pics={}, Q=K.list.filter(function(k){ return k.day.slice(0,7)===K.ym; }), L=Q.map(function(k){ return k.res==='이상'?{id:k.id,n:k.n,dn:k.fn}:{id:k.id,n:Math.min(1,k.n),dn:0,sz:480}; }); 
    hzPull(L,pics,function(a,n){ if(n) btn.textContent='사진 '+a+' / '+n; },function(){ return false; },'getForkPhoto').then(function(z){ return (Q.some(function(k){ return k.res!=='미사용'; })?call('getForkSign',token,{ym:K.ym}):Promise.resolve({ok:true,signs:{}})).then(function(r){ if(!r.ok) throw new Error(r.message); return Promise.all(Object.keys(r.signs).map(function(i){ return sgImg(r.signs[i]).then(function(p){ pics['s_'+i]=p; }); })); }).then(function(){ return z; }); }).then(function(z){ saveBlob({blob:fkXlsx(K,pics),name:'지게차 일일점검표_'+K.ym+'.xlsx'});
      if(z.bad) alert('사진 '+z.bad+'장을 불러오지 못했습니다. 엑셀에 「사진 누락」으로 표시했으니 다시 내려받아 주십시오.'); else toast('엑셀을 내려받았습니다.'); }).catch(function(e){ console.error(e); toast('엑셀을 만들지 못했습니다. 다시 시도해 주십시오.'); }).then(end);
}
/* 2호기 2.5톤 입식 지게차 */
function fkT(f){ return f.name+(f.ton?' '+f.ton+(/지게차/.test(f.name+f.ton)?'':' 지게차'):''); }
function fkJ(f){ var m=/^정\s*([^\/]+?)\s*(?:\/\s*(.*))?$/.exec(f.drv||''); return m?[m[1],m[2]||'']:null; }   // '정 ○○ / 부 ○○'
function fkMine(f){ var n=String(D.user&&D.user.name||'').trim(); return n.length>1&&String(f.drv||'').split(/[^가-힣A-Za-z0-9]+/).indexOf(n)>=0; }
function fkToday(adm){
  var n=fk.forks.length, done=fk.forks.filter(function(f){ return fkOn(f,fk.day); }).length;
  var h='<div class="card kprog"><div class="kt"><b>'+(+fk.day.slice(5,7))+'월 '+(+fk.day.slice(8))+'일 작업 전 점검</b><span>'+done+' / '+n+'대</span></div><div class="kbar"><i style="width:'+(n?Math.round(done/n*100):0)+'%"></i></div></div>';
  fk.list.filter(fkBad).forEach(function(x){ var w=x.fix==='조치 필요'; h+='<button class="fk-bad'+(w?'':' run')+'" data-fv="'+esc(x.id)+'"><b>'+esc(x.name)+' '+(w?(adm?'이상 확인 필요':'이상 · 관리자 확인 전'):'수리 중')+'</b><span>'+esc(x.note)+'</span><small>'+(w?esc(x.day.slice(5).replace('-','/'))+' '+esc(x.who):esc(x.cnote.split('\n')[0]))+' · 수리가 끝날 때까지 사용 금지</small></button>'; });
  h+='<div class="fk-l">'+fk.forks.map(function(f){ var J=fkJ(f), x=fkOn(f,fk.day), r=x&&(x.fix==='완료'?['ok','수리 완료']:x.fix==='수리 중'?['df','수리 중']:FKR[x.res]); return '<button class="fk-i'+(r?' '+r[0]:'')+'" data-fk="'+esc(f.id)+'">'+ICON.fork+'<span>'+(fkMine(f)?'<u>내 담당</u>':'')+'<b>'+esc(fkT(f))+'</b>'+(J?'<small class="dr">'+esc(f.memo?f.memo+' · ':'')+'<b>정 '+esc(J[0])+'</b>'+(J[1]?' · <i>'+esc(J[1])+'</i>':'')+'</small>':f.drv||f.memo?'<small class="dr">'+esc([f.memo,f.drv].filter(Boolean).join(' · '))+'</small>':'')+(x?'<small>점검 '+esc(x.who)+' · '+esc(x.tm)+'</small>':J||f.drv||f.memo?'':'<small>점검 전</small>')+'</span><em>'+(r?r[1]:'점검하기')+'</em></button>'; }).join('')+'</div>';
  return h+(adm?'<div class="fk-a"><button class="btn sm ghost" id="fkSet">지게차 관리</button></div>':'');
}
/* 이 달 표에 나올 지게차: 지금 쓰는 것과, 지금은 뺐지만 이 달 기록이 있는 것 */
function fkCols(){ var L=fk.forks.slice(); fk.list.forEach(function(x){ if(x.day.slice(0,7)===fk.ym&&!L.some(function(f){ return f.id===x.fork; })) L.push({id:x.fork,name:x.name,memo:''}); }); return L; }
function fkMonth(){
  var F=fkCols(), y=+fkYm.slice(0,4), m=+fkYm.slice(5), last=new Date(y,m,0).getDate(), h='<div class="fk-mh"><button class="btn sm ghost" data-fm="-1" aria-label="이전 달">‹</button><b id="fkYm">'+y+'년 '+m+'월</b><button class="btn sm ghost" data-fm="1" aria-label="다음 달"'+(fkYm>=fk.day.slice(0,7)?' disabled':'')+'>›</button>'+(can('report')&&fk.ym===fkYm?'<button class="btn sm" id="fkX">점검표 엑셀</button>':'')+'</div><div id="fkMt">';
  if(fk.ym!==fkYm) return h+'<div class="empty">불러오는 중…</div></div>';
  if(fkYm===fk.day.slice(0,7)) last=+fk.day.slice(8);
  h+='<div class="card fk-w"><table class="fk-m"><thead><tr><th>날짜</th>'+F.map(function(f){ return '<th>'+esc(f.name)+(f.ton?'<small>'+esc(f.ton)+'</small>':'')+(fkJ(f)?'<small>'+esc(fkJ(f)[0])+'</small>':'')+'</th>'; }).join('')+'</tr></thead><tbody>';
  for(var d=last;d>=1;d--){ var day=fkYm+'-'+('0'+d).slice(-2), w=new Date(y,m-1,d).getDay(); h+='<tr><th class="'+(w===0?'su':w===6?'sa':'')+'">'+d+' <small>'+DOW[w]+'</small></th>'+F.map(function(f){ var x=fkOn(f,day); return '<td>'+(x?'<button data-fv="'+esc(x.id)+'" class="'+FKR[x.res][0]+(fkBad(x)?' op':'')+'">'+(x.res==='정상'?'정상':x.res==='이상'?(x.fix==='완료'?'수리 완료':x.fix==='수리 중'?'수리 중':'이상'):'사용 안 함')+'</button>':'')+'</td>'; }).join('')+'</tr>'; }
  return h+'</tbody></table></div></div>';
}
/* 서명: 손가락이나 마우스로 그은 선을 300×180 좌표 글자로 둠 ("x,y x,y;x,y …"). 그림 파일보다 훨씬 작음 */
function sgSvg(s){ return '<svg class="sg-v" viewBox="0 0 300 180" role="img" aria-label="서명">'+String(s).split(';').map(function(p){ return '<polyline points="'+esc(p)+'"/>'; }).join('')+'</svg>'; }
function sgPad(el,d,on){
  el.innerHTML='<div class="sg"><canvas width="600" height="360" aria-label="서명 칸"></canvas><i>여기에 서명</i></div><button type="button" class="sg-x">다시 쓰기</button>';
  var c=el.querySelector('canvas'), g=c.getContext('2d'), L=d.sign?d.sign.split(';').map(function(p){ return p.split(' ').map(function(q){ return q.split(',').map(Number); }); }):[], cur=null;
  g.lineWidth=7; g.lineCap=g.lineJoin='round'; g.strokeStyle='#1B1F28';
  var seg=function(p,q){ g.beginPath(); g.moveTo(p[0]*2,p[1]*2); g.lineTo(q[0]*2,q[1]*2); g.stroke(); }, st=function(){ el.classList.toggle('has',!!L.length); };
  var at=function(e){ var b=c.getBoundingClientRect(), f=function(v,m){ return Math.max(0,Math.min(m,Math.round(v))); }; return [f((e.clientX-b.left)/b.width*300,300),f((e.clientY-b.top)/b.height*180,180)]; };
  L.forEach(function(p){ p.forEach(function(q,i){ seg(p[i?i-1:0],q); }); }); st();
  c.onpointerdown=function(e){ if(cur||e.button>0) return; e.preventDefault(); try{ c.setPointerCapture(e.pointerId); }catch(x){} cur=[at(e)]; cur.id=e.pointerId; L.push(cur); seg(cur[0],cur[0]); st(); };
  c.onpointermove=function(e){ if(!cur||e.pointerId!==cur.id) return; var q=at(e), p=cur[cur.length-1]; if(Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])<4) return; seg(p,q); cur.push(q); };
  c.onpointerup=c.onpointercancel=function(e){ if(!cur||e.pointerId!==cur.id) return; cur=null; d.sign=L.map(function(p){ return p.map(function(q){ return q.join(','); }).join(' '); }).join(';').slice(0,5900).replace(/[ ;][^ ;]*$/,function(t){ return /^[ ;]\d+,\d+$/.test(t)?t:''; }); if(on) on(); };
  el.querySelector('.sg-x').onclick=function(){ L=[]; cur=null; d.sign=''; g.clearRect(0,0,600,360); st(); };
}
function sgOk(s){ return String(s||'').split(/[ ;]/).length>=4; }
/* 엑셀에 넣을 서명 그림: 빈 곳을 잘라 내고 칸이 작아도 보이게 굵게 */
function sgImg(s){
  var L=s.split(';').map(function(p){ return p.split(' ').map(function(q){ return q.split(',').map(Number); }); }), A=[].concat.apply([],L), X=A.map(function(q){ return q[0]; }), Y=A.map(function(q){ return q[1]; }), x0=Math.min.apply(null,X), y0=Math.min.apply(null,Y), w=Math.max.apply(null,X)-x0, h=Math.max.apply(null,Y)-y0, t=Math.max(w,h*.8,20)/24, m=t, z=240/(Math.max(w,h)+2*m);
  var c=document.createElement('canvas'); c.width=Math.max(20,Math.round((w+2*m)*z)); c.height=Math.max(20,Math.round((h+2*m)*z)); var g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.lineWidth=t*z; g.lineCap=g.lineJoin='round'; g.strokeStyle='#1B1F28';
  L.forEach(function(p){ g.beginPath(); p.concat(p.length<2?p:[]).forEach(function(q,i){ g[i?'lineTo':'moveTo']((q[0]-x0+m)*z,(q[1]-y0+m)*z); }); g.stroke(); });
  return canvasBlob({c:c,q:.9}).then(function(b){ return new Response(b).arrayBuffer(); }).then(function(b){ return {b:new Uint8Array(b),w:c.width,h:c.height}; });
}
function fkForm(f){
  var d=fkDraft[f.id]; if(!d||d.day!==fk.day) d=fkDraft[f.id]={day:fk.day,v:{},note:'',sign:'',pics:[],cid:newCid()};
  var sub=[f.memo,f.no,f.drv?'담당 '+f.drv:''].filter(Boolean).join(' · '), m=modal('<h2>'+esc(fkT(f))+' 점검</h2>'+(sub?'<p class="muted" style="margin-top:2px">'+esc(sub)+'</p>':'')+'<button type="button" class="fk-all" id="fkAll"></button><div class="fk-q">'+fk.items.map(function(t,i){ var p=t.split(' ('); return '<div class="fk-r" data-i="'+i+'"><span><b>'+(i+1)+'. '+esc(p[0])+'</b>'+(p[1]?'<small>'+esc(p[1].replace(/\)$/,''))+'</small>':'')+'</span><button type="button" data-v="1">정상</button><button type="button" data-v="0">이상</button></div>'; }).join('')+'</div>'+
    '<div id="fkN"><label class="f" for="fkT">이상 내용</label><textarea class="inp" id="fkT" maxlength="500" placeholder="예: 후진 경보음이 울리지 않음">'+esc(d.note)+'</textarea></div><label class="f" id="fkPl"></label><div id="hP"></div><label class="f">점검자 서명 (필수)</label><div id="fkSg"></div>'+
    '<p class="kinfo">점검자 '+esc(D.user.name)+' · 날짜와 시각은 자동으로 기록됩니다.</p><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG">점검 등록</button></div><button class="fk-off" id="fkO">오늘 사용 안 함</button>',{locked:true,nofocus:true});
  var pk=hzPicker($('hP'),d.pics,(hz&&hz.maxPics)||4), bad=function(){ return fk.items.some(function(t,i){ return d.v[i]===0; }); };
  var draw=function(){ m.el.querySelectorAll('.fk-r').forEach(function(r){ var v=d.v[r.dataset.i]; r.classList.toggle('no',v===0); r.querySelectorAll('button').forEach(function(b){ var on=v===+b.dataset.v; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }); }); $('fkAll').textContent=bad()?'나머지 모두 정상':'전체 이상 없음'; $('fkAll').classList.toggle('on',fk.items.every(function(t,i){ return d.v[i]!=null; })); $('fkN').classList.toggle('hidden',!bad()); $('fkPl').textContent=bad()?'이상 부위 사진 (필수)':'지게차 사진 (필수)'; };
  m.el.querySelectorAll('.fk-r button').forEach(function(b){ b.onclick=function(){ d.v[b.parentNode.dataset.i]=+b.dataset.v; draw(); }; }); draw();
  /* 이상으로 고른 항목은 그대로 두고 나머지를 정상으로 채운 뒤, 다음에 할 곳으로 내려감 */
  $('fkAll').onclick=function(){ fk.items.forEach(function(t,i){ if(d.v[i]!==0) d.v[i]=1; }); draw(); $('hE').textContent=''; $(bad()?'fkN':d.pics.length?'fkSg':'fkPl').scrollIntoView({block:'center',behavior:'smooth'}); };
  sgPad($('fkSg'),d,function(){ $('hE').textContent=''; }); $('fkT').oninput=function(){ d.note=this.value; }; $('hX').onclick=m.close;
  var send=function(o,res,msg){
    var at=nowAt(); delete fkDraft[f.id]; m.close(); toast(msg);
    bgAdd('fork','addForkCheck',f.name+' 점검',Object.assign({fork:f.id},o),{id:'new_'+o.cid,day:at.slice(0,10),tm:at.slice(11),fork:f.id,name:f.name,who:D.user.name,res:res,note:o.note||'',fix:res==='이상'?'조치 필요':'',items:(o.items||[]),sg:0,n:0,fn:0,cwho:'',cnote:'',fnote:'',fwho:'',canDel:false},o.off?null:{pg:'fork',k:f.id,dr:d});
  };
  $('hG').onclick=function(){
    var miss=-1; fk.items.forEach(function(t,i){ if(miss<0&&d.v[i]==null) miss=i; });
    var e=miss>=0?(miss+1)+'번 항목을 선택해 주십시오.':pk.busy()?'사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.':bad()&&!d.note.trim()?'이상 내용을 입력해 주십시오.':!d.pics.length?(bad()?'이상 부위 사진을 올려 주십시오.':'지게차 사진을 1장 이상 올려 주십시오.'):!sgOk(d.sign)?'점검자 서명을 해 주십시오.':'';
    if(e){ $('hE').textContent=e; var at=miss>=0?m.el.querySelector('.fk-r[data-i="'+miss+'"]'):bad()&&!d.note.trim()?$('fkN'):!d.pics.length?$('fkPl'):$('fkSg'); m.el.querySelectorAll('.fk-m1').forEach(function(x){ x.remove(); }); if(miss<0&&!pk.busy()) at.insertAdjacentHTML('beforebegin','<p class="fk-m1">'+esc(e)+'</p>'); at.scrollIntoView({block:'center',behavior:'smooth'}); return; }
    send({items:fk.items.map(function(t,i){ return [t,d.v[i]]; }),note:bad()?d.note:'',photos:d.pics,sign:d.sign,cid:d.cid},bad()?'이상':'정상',bad()?'이상을 등록했습니다. 관리자 확인과 수리가 끝날 때까지 사용하지 마십시오.':'점검을 등록했습니다.');
  };
  m.el.addEventListener('pointerdown',function(e){ if(e.target.id!=='hG') m.el.querySelectorAll('.fk-m1').forEach(function(x){ x.style.visibility='hidden'; }); });
  $('fkO').onclick=function(){ if(confirm(f.name+'을(를) 오늘 사용하지 않는 것으로 기록하시겠습니까?')) send({off:true,cid:d.cid+'o'},'미사용','오늘 사용 안 함으로 기록했습니다.'); };
}
function fkView(x){
  if(!x) return;
  var ph=function(k,n){ var h=''; for(var i=0;i<n;i++) h+='<div class="hz-ph" data-fp="'+k+'_'+i+'">'+hzImg('','사진')+'</div>'; return n?'<div class="hz-g">'+h+'</div>':''; }, row=function(l,v){ return '<div class="hz-r"><span>'+l+'</span><p class="esc-nl">'+esc(v)+'</p></div>'; }, f=fk.forks.filter(function(y){ return y.id===x.fork; })[0];
  var h='<h2>'+esc(x.name)+' 점검 기록</h2><div class="hz-m" style="margin:8px 0 10px"><span class="kst '+(x.res==='이상'?'R':x.res==='정상'?'G':'')+'">'+FKR[x.res][1]+'</span>'+'</div>'+(x.fix?'<ol class="ps-s fk-s">'+['이상 등록','관리자 확인','수리 완료'].map(function(t,i){ var c=x.fix==='완료'?2:x.fix==='수리 중'?1:0; return '<li class="'+(i<=c?'on':'')+(i===c?' cur':'')+'"'+(i===c?' aria-current="step"':'')+'>'+t+'</li>'; }).join('')+'</ol>':'')+row('점검일',x.day+' '+x.tm)+row('점검자',x.who);
  if(x.items.length) h+='<div class="fk-c">'+x.items.map(function(t){ return '<div class="'+(t[1]?'':'no')+'"><span>'+esc(t[0].split(' (')[0])+'</span><b>'+(t[1]?'정상':'이상')+'</b></div>'; }).join('')+'</div>';
  if(x.note) h+=row('이상 내용',x.note); h+=ph(0,x.n); if(x.sg) h+='<div class="hz-r"><span>서명</span><div id="fkSv"></div></div>';
  if(x.wait) h+='<p class="fk-n">등록하는 중입니다.</p>';
  var adm=can('users')&&!x.wait, wait=x.fix==='조치 필요'&&!x.wait, fin=x.fix==='수리 중'&&!x.wait;
  if(x.cwho) h+=row('관리자 확인',x.cwho+' · '+x.cat)+row('수리 방법',x.cnote);
  if(x.fix==='완료') h+=row('수리 내용',x.fnote)+row('등록자',x.fwho+' · '+x.fat)+ph(1,x.fn);
  if(wait&&!adm) h+='<p class="fk-n">관리자가 확인하면 수리가 진행됩니다. 그때까지 사용하지 마십시오.</p>';
  if(wait&&adm) h+='<label class="f">수리 방법</label><div class="hz-s" id="fkH"><button type="button" data-v="자체 수리">자체 수리</button><button type="button" data-v="업체 수리">업체 수리</button></div><label class="f" for="fkE">수리 예정일 (선택)</label><input class="inp" id="fkE" type="date" min="'+esc(fk.day)+'"><label class="f" for="fkM">전달할 내용 (선택)</label><textarea class="inp" id="fkM" maxlength="300" placeholder="예: 정비 업체에 연락함. 그동안 3호기 사용"></textarea>';
  if(fin) h+='<label class="f" for="fkD">수리 내용</label><textarea class="inp" id="fkD" maxlength="500" placeholder="예: 정비 업체에서 경보기 교체, 작동 확인"></textarea><label class="f">수리 후 사진 (선택)</label><div id="hP"></div>';
  h+='<div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button>'+(fin?'<button class="btn" id="hG">수리 완료</button>':wait&&adm?'<button class="btn" id="fkC">확인 · 수리 진행</button>':x.res==='미사용'&&x.day===fk.day&&f&&!x.wait?'<button class="btn" id="fkU">사용 전 점검</button>':'')+'</div>'+(x.canDel&&!x.wait?'<button class="fk-off" id="fkK">기록 삭제</button>':'');
  var m=modal(h,{locked:fin||(wait&&adm),nofocus:true}), pics=[], cid=newCid(); $('hX').onclick=m.close;
  m.el.querySelectorAll('[data-fp]').forEach(function(b){ var a=b.dataset.fp.split('_'); call('getForkPhoto',token,x.id,+a[0],+a[1]).then(function(r){ if(r.ok) b.innerHTML='<img src="data:image/jpeg;base64,'+r.data+'" alt="사진">'; }).catch(function(){}); });
  if($('fkSv')) call('getForkSign',token,{id:x.id}).then(function(r){ var e=$('fkSv'); if(r.ok&&r.signs[x.id]&&e) e.innerHTML=sgSvg(r.signs[x.id]); }).catch(function(){});
  if($('fkC')){ var how=''; $('fkH').querySelectorAll('button').forEach(function(b){ b.onclick=function(){ how=b.dataset.v; $('fkH').querySelectorAll('button').forEach(function(c){ c.classList.toggle('on',c===b); }); }; });
    $('fkC').onclick=function(){ if(!how){ $('hE').textContent='수리 방법을 선택해 주십시오.'; return; } var due=$('fkE').value, nt=$('fkM').value.trim(); m.close(); toast('이상을 확인했습니다. 직원 화면에 수리 중으로 표시됩니다.'); bgAdd('fork','confirmForkCheck',x.name+' 이상 확인',{id:x.id,how:how,due:due,note:nt},{id:x.id,fix:'수리 중',cwho:D.user.name,cat:nowAt(),cnote:how+(due?' · 예정일 '+due:'')+(nt?'\n'+nt:'')}); }; }
  if($('fkU')) $('fkU').onclick=function(){ m.close(); fkForm(f); };
  if($('hG')){ var pk=hzPicker($('hP'),pics,4); $('hG').onclick=function(){ var t=$('fkD').value.trim(), e=pk.busy()?'사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.':!t?'수리 내용을 입력해 주십시오.':''; if(e){ $('hE').textContent=e; return; } m.close(); toast('수리 완료로 등록했습니다.'); bgAdd('fork','fixForkCheck',x.name+' 수리 완료',{id:x.id,note:t,photos:pics,cid:cid},{id:x.id,fix:'완료',fwho:D.user.name,fat:nowAt(),fnote:t}); }; }
  if($('fkK')) $('fkK').onclick=function(){ if(!confirm('이 점검 기록을 삭제하시겠습니까?')) return; var b=this; b.disabled=true; call('deleteForkCheck',token,x.id).then(function(r){ if(!r.ok){ b.disabled=false; toast(r.message); return; } m.close(); toast('삭제했습니다.'); fkLoad(); }).catch(function(){ b.disabled=false; toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); };
}
function fkManage(){
  var m=modal('<h2>지게차 관리</h2><div class="fk-g">'+fk.forks.map(function(f){ return '<div><span><b>'+esc(f.name)+'</b><small>'+esc(f.memo)+'</small></span><button class="btn sm ghost" data-e="'+esc(f.id)+'">수정</button><button class="btn sm ghost danger" data-d="'+esc(f.id)+'">삭제</button></div>'; }).join('')+'</div><div class="acts"><button class="btn ghost" data-close>닫기</button><button class="btn" id="fkA">지게차 등록</button></div>'), by=function(id){ return fk.forks.filter(function(f){ return f.id===id; })[0]; };
  $('fkA').onclick=function(){ m.close(); fkEdit(); };
  m.el.querySelectorAll('[data-e]').forEach(function(b){ b.onclick=function(){ m.close(); fkEdit(by(b.dataset.e)); }; });
  m.el.querySelectorAll('[data-d]').forEach(function(b){ b.onclick=function(){ if(!confirm(by(b.dataset.d).name+'을(를) 목록에서 삭제하시겠습니까? 지난 점검 기록은 남습니다.')) return; call('deleteFork',token,b.dataset.d).then(function(r){ toast(r.ok?'삭제했습니다.':r.message); m.close(); fkLoad(); }).catch(function(){ toast('처리하지 못했습니다. 다시 시도해 주십시오.'); }); }; });
}
function fkEdit(f){
  var m=modal('<h2>지게차 '+(f?'수정':'등록')+'</h2><label class="f" for="fkA1">이름</label><input class="inp" id="fkA1" maxlength="30" placeholder="예: 1호기" value="'+esc(f?f.name:'')+'"><label class="f" for="fkA2">위치 (선택)</label><input class="inp" id="fkA2" maxlength="40" placeholder="예: 공장동" value="'+esc(f?f.memo:'')+'"><label class="f" for="fkA3">장비 톤급 (선택)</label><input class="inp" id="fkA3" maxlength="20" placeholder="예: 2.5톤 입식" value="'+esc(f?f.ton:'')+'"><label class="f" for="fkA4">장비 NO (선택)</label><input class="inp" id="fkA4" maxlength="30" value="'+esc(f?f.no:'')+'"><label class="f" for="fkA5">지정 운전자 (선택)</label><input class="inp" id="fkA5" maxlength="40" value="'+esc(f?f.drv:'')+'"><p class="kinfo">여기 적은 내용이 점검표 엑셀 위쪽에 들어갑니다.</p><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="hG">'+(f?'저장':'등록')+'</button></div>');
  $('hG').onclick=function(){ if(!$('fkA1').value.trim()){ $('hE').textContent='이름을 입력해 주십시오.'; return; } hzSend(this,$('hE'),'saveFork',{id:f?f.id:'',name:$('fkA1').value,memo:$('fkA2').value,ton:$('fkA3').value,no:$('fkA4').value,drv:$('fkA5').value},function(){ m.close(); toast(f?'저장했습니다.':'지게차를 등록했습니다.'); fkLoad(); }); };
}
/* 점검표 엑셀: 지게차 한 대에 시트 하나, A4 가로 한 장. 항목×날짜 표와 이상·조치 내역 */
/* 사진 칸 안에 비율을 지켜 배치. a,b = 첫 칸·끝 칸, H = 칸 높이(픽셀) */
function fkPut(P,n,name,a,b,row,H,reg,pd,pw){
  if(pd==null) pd=6;
  var px=pw||function(i){ return i===0?35:i===1?210:32; }, W=-2*pd, i, best=-1, cols=1, bw=0, bh=0, g=6, anc=''; for(i=a;i<=b;i++) W+=px(i); H-=2*pd;
  for(var cc=1;cc<=n;cc++){ var rr=Math.ceil(n/cc), w1=(W-g*(cc-1))/cc, h1=(H-g*(rr-1))/rr, sum=P.reduce(function(t,p){ var z=Math.min(w1/p.w,h1/p.h); return t+p.w*p.h*z*z; },0); if(sum>best){ best=sum; cols=cc; bw=w1; bh=h1; } }
  P.forEach(function(p,k){ var z=Math.min(bw/p.w,bh/p.h), w=p.w*z, h=p.h*z, x=pd+(k%cols)*(bw+g)+(bw-w)/2, y=pd+Math.floor(k/cols)*(bh+g)+(bh-h)/2, c=a, id=reg(p), e=function(v){ return Math.round(v*9525); }; while(x>=px(c)&&c<b){ x-=px(c); c++; }
    anc+='<xdr:oneCellAnchor><xdr:from><xdr:col>'+c+'</xdr:col><xdr:colOff>'+e(x)+'</xdr:colOff><xdr:row>'+(row-1)+'</xdr:row><xdr:rowOff>'+e(y)+'</xdr:rowOff></xdr:from><xdr:ext cx="'+e(w)+'" cy="'+e(h)+'"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+id[0]+'" name="'+name+' '+(k+1)+'"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="'+id[1]+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+e(w)+'" cy="'+e(h)+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>'; });
  return anc;
}
/* 첫 장은 점검표(기장·팀장 결재란은 출력해서 서명), 사진이 있으면 다음 장부터 한 장에 두 건씩 */
function fkXlsx(fk,pics){
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS='http://schemas.openxmlformats.org/', R=NS+'officeDocument/2006/relationships', x=function(v){ return esc(String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')); };
  var y=+fk.ym.slice(0,4), mo=+fk.ym.slice(5), last=new Date(y,mo,0).getDate(), col=function(i){ return i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(39+i); }, E=col(32);
  var bd='<border><left style="thin"><color rgb="FFB4BBC7"/></left><right style="thin"><color rgb="FFB4BBC7"/></right><top style="thin"><color rgb="FFB4BBC7"/></top><bottom style="thin"><color rgb="FFB4BBC7"/></bottom></border>', xf=function(f,fl,b,h,w){ return '<xf xfId="0" fontId="'+f+'" fillId="'+fl+'" borderId="'+b+'" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="'+h+'" vertical="center"'+(h==='left'&&b===1?' indent="1"':'')+(w?' wrapText="1"':'')+'/></xf>'; };
  var fn=function(sz,b,c){ return '<font>'+(b?'<b/>':'')+'<sz val="'+sz+'"/><color rgb="FF'+c+'"/><name val="맑은 고딕"/></font>'; };
  // 0 기본 1 제목 2 정보 3 머리글 4 항목 5 칸 6 이상 7 이름(작게) 8 왼쪽 글 9 토요일 머리글 10 가운데 줄바꿈 11 일요일 머리글 12 정상 13 주말 칸 14 안내 글 15 사용 안 함 16 아래쪽 항목 17 주말 정상 18 주말 이름 19 주말 사용 안 함. 출력해서 보는 표라 바탕은 밝게
  var fl=function(c){ return '<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/></patternFill></fill>'; }, C='center';
  var XF=[xf(1,0,2,'left'),xf(5,0,0,'left'),xf(2,2,1,C,1),xf(0,0,1,'left',1),xf(0,0,1,C),xf(3,3,1,C),xf(4,0,1,C,1),xf(0,0,1,'left',1),xf(7,5,1,C),xf(0,0,1,C,1),xf(8,6,1,C),xf(6,0,1,C),xf(0,4,1,C),xf(9,0,0,'left'),xf(9,0,1,C),xf(5,2,1,'left'),xf(6,4,1,C),xf(4,4,1,C,1),xf(9,4,1,C)];
  var sty=X+'<styleSheet xmlns="'+NS+'spreadsheetml/2006/main"><fonts count="10">'+fn(10,0,'1B1F28')+fn(18,1,'1B1F28')+fn(10,1,'2B3240')+fn(12,1,'C02A15')+fn(7,0,'1B1F28')+fn(10,1,'1B1F28')+fn(11,1,'0F7A4C')+fn(10,1,'1D4FA8')+fn(10,1,'C02A15')+fn(9,0,'5B6270')+'</fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+fl('EAEEF4')+fl('FBDAD4')+fl('F6F8FB')+fl('DFE9F8')+fl('FBE6E2')+'</fills><borders count="3"><border/>'+bd+'<border><left/><right/><top/><bottom style="medium"><color rgb="FFD93A22"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="'+(XF.length+1)+'"><xf xfId="0"/>'+XF.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var used={}, sh=fkCols().map(function(f){
    var rows='', mg=[], r=0, L=fk.list.filter(function(k){ return k.fork===f.id&&k.day.slice(0,7)===fk.ym; }).sort(function(a,b){ return a.day<b.day?-1:1; }), on={}, names=[]; L.forEach(function(k){ on[+k.day.slice(8)]=k; k.items.forEach(function(t){ if(names.indexOf(t[0])<0) names.push(t[0]); }); }); fk.items.forEach(function(t){ if(names.indexOf(t)<0&&!names.length) names=fk.items.slice(); });
    var c=function(i,v,s){ return '<c r="'+col(i)+r+'" s="'+s+'"'+(v===''||v==null?'/>':typeof v==='number'?'><v>'+v+'</v></c>':' t="inlineStr"><is><t xml:space="preserve">'+x(v)+'</t></is></c>'); }, line=function(ht,a){ rows+='<row r="'+r+'" ht="'+ht+'" customHeight="1">'+a.join('')+'</row>'; };
    var days=function(s,fnc){ var a=[]; for(var d=1;d<=31;d++){ var q=fnc(d); a.push(c(d+1,q[0],q[1]==null?s:q[1])); } return a; };
    var span=function(ht,parts){ var a=[]; parts.forEach(function(p){ for(var i=p[0];i<=p[1];i++) a.push(c(i,i===p[0]?p[2]:'',p[3])); if(p[1]>p[0]) mg.push(col(p[0])+r+':'+col(p[1])+r); }); line(ht,a); };
    var md=[], anc='', reg=function(p){ var v=md.push(p); return [v+1,'rId'+v]; }, bx=function(s1,s2){ return [[21,22,s1,3],[23,27,s2?s2[0]:'',s2?3:5],[28,32,s2?s2[1]:'',s2?3:5]]; };
    r=1; span(30,[[0,20,'지게차 일일점검표   |   '+f.name+(f.memo?'   |   '+f.memo:''),1]].concat(bx('결재',['기장','팀장'])));
    r=2; span(20,[[0,1,'점검 월',3],[2,6,'소속',3],[7,11,'지정 운전자',3],[12,16,'장비 NO',3],[17,20,'장비 톤급',3]].concat(bx('')));
    r=3; span(30,[[0,1,y+'년 '+mo+'월',5],[2,6,'광진티엘에스',5],[7,11,f.drv||'',5],[12,16,f.no||'',5],[17,20,f.ton||'',5]].concat(bx('')));
    mg=mg.filter(function(q){ return !/^(V|X|AC)[123]:/.test(q); }); mg.push('V1:W3','X1:AB1','AC1:AG1','X2:AB3','AC2:AG3'); r=4; line(6,[]);
    r=5; var we=function(d){ return d>last?-1:[2,0,0,0,0,0,1][new Date(y,mo-1,d).getDay()]; }, W=function(d,a,b){ return we(d)?b:a; }; line(22,[c(0,'번호',3),c(1,'점검 항목',3)].concat(days(3,function(d){ return [d<=last?d:'',{1:9,2:11}[we(d)]||3]; })));
    names.forEach(function(t,i){ r++; line(20.5,[c(0,i+1,5),c(1,t,4)].concat(days(5,function(d){ var k=on[d]; if(!k) return ['',W(d,5,13)]; if(k.res==='미사용') return ['–',W(d,15,19)]; var z=k.items.filter(function(q){ return q[0]===t; })[0]; return z?(z[1]?['○',W(d,12,17)]:['×',6]):['',W(d,5,13)]; }))); });
    r++; line(16,[c(0,'',3),c(1,'점검 시각',16)].concat(days(7,function(d){ return [on[d]?on[d].tm:'',W(d,7,18)]; })));
    r++; line(24,[c(0,'',3),c(1,'점검자',16)].concat(days(7,function(d){ return [on[d]?on[d].who:'',W(d,7,18)]; })));
    r++; line(30,[c(0,'',3),c(1,'점검자 서명',16)].concat(days(5,function(d){ var p=on[d]&&pics['s_'+on[d].id]; if(p) anc+=fkPut([p],1,'서명 '+d+'일',d+1,d+1,r,40,reg,1); return [!p&&on[d]&&on[d].sg?'서명 누락':'',5]; })));
    r++; span(18,[[0,32,'○ 정상    × 이상    – 사용 안 함    빈칸: 점검 기록 없음      |      이상이 있으면 사용을 멈추고 관리자에게 알릴 것      |      지정 운전자 외 탑승 금지',14]]);
    r++; line(4,[]);
    r++; span(20,[[0,1,'점검일',3],[2,11,'문제점',3],[12,21,'조치 내용',3],[22,25,'정비 등록자',3],[26,29,'정비 완료',3],[30,32,'서명',3]]);
    var B=L.filter(function(k){ return k.res==='이상'; }); (B.length?B:[null]).forEach(function(k){ r++; var a=k?k.items.filter(function(t){ return !t[1]; }).map(function(t){ return t[0].split(' (')[0]; }).join(', ')+'\n'+k.note:'이상 없음', b=k?(k.cwho?'확인: '+k.cwho+' '+k.cat+' · '+k.cnote+'\n':'')+(k.fix==='완료'?'수리: '+k.fnote:k.fix==='수리 중'?'수리 중':'관리자 확인 전'):''; if(!k&&!L.length) a=''; span(k?Math.max(32,Math.min(200,Math.max(fkLines(a,38),fkLines(b,38))*14+6)):22,[[0,1,k?k.day:'',5],[2,11,a,8],[12,21,b,8],[22,25,k?k.fwho:'',5],[26,29,k?k.fat:'',10],[30,32,'',5]]); });
    for(var bl=Math.max(1,B.length);bl<4;bl++){ r++; span(22,[[0,1,'',5],[2,11,'',8],[12,21,'',8],[22,25,'',5],[26,29,'',5],[30,32,'',5]]); }   // 출력해서 손으로 적을 빈 줄
    var brk=[], N=L.filter(function(k){ return k.res!=='이상'&&k.n; }), G=[[0,1],[2,6],[7,11],[12,16],[17,21],[22,26],[27,32]];
    /* 정상인 날의 사진과 서명: 한 달 치를 한 쪽에 모음 (한 줄에 7일). 원본 사진은 앱에 있음 */
    if(N.length){ brk.push(r); r++; span(26,[[0,32,f.name+' 일일 점검 사진과 서명   |   '+y+'년 '+mo+'월',2]]); for(var u=0;u<N.length;u+=7){ (function(R7){
      r++; span(26,G.map(function(g,i){ var k=R7[i], p=k&&pics['s_'+k.id]; if(p) anc+=fkPut([p],1,'서명 '+(+k.day.slice(8))+'일',i?g[1]-1:1,g[1],r,35,reg,1); return [g[0],g[1],k?(+k.day.slice(8))+'일 '+k.who:'',8]; }));
      r++; span(104,G.map(function(g,i){ var k=R7[i], p=k&&pics[k.id+'_0_0']; if(p) anc+=fkPut([p],1,(+k.day.slice(8))+'일 사진',g[0],g[1],r,138,reg,3); return [g[0],g[1],k&&!p?'사진 누락':'',5]; })); })(N.slice(u,u+7)); } }
    var F=L.filter(function(k){ return k.res==='이상'&&k.n+k.fn; }); F.forEach(function(k,i){
      if(i%2===0){ brk.push(r); r++; span(26,[[0,32,f.name+' 이상 사진   |   '+y+'년 '+mo+'월',2]]); }
      r++; span(34,[[0,32,k.day+'   '+(k.res==='이상'?k.items.filter(function(t){ return !t[1]; }).map(function(t){ return t[0].split(' (')[0]; }).join(', ')+'\n'+k.note.replace(/\s+/g,' ').slice(0,150):'정상'),8]]);
      r++; span(18,[[0,13,k.res==='이상'?'이상 부위':'점검 사진',3],[14,32,k.res==='이상'?'수리 후':'',3]]);
      r++; var put=function(k2,n,nm,a,b){ var P=[]; for(var q=0;q<n;q++) if(pics[[k.id,k2,q].join('_')]) P.push(pics[[k.id,k2,q].join('_')]); anc+=fkPut(P,n,nm,a,b,r,320,reg); return n?(P.length<n?'사진 누락 '+(n-P.length)+'장':''):k.res!=='이상'?'':k2?(k.fix==='완료'?'사진 없음':'수리 전'):'사진 없음'; };
      span(240,[[0,13,put(0,k.n,'이상 부위',0,13),5],[14,32,put(1,k.fn,'수리 후',14,32),5]]);
      r++; line(6,[]); });
    var nm=f.name.replace(/[\\\/?*\[\]:']/g,' ').slice(0,25)||'지게차', n0=nm, z=2; while(used[nm.toLowerCase()]) nm=n0+' '+z++; used[nm.toLowerCase()]=1;
    return [nm,X+'<worksheet xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="5" customWidth="1"/><col min="2" max="2" width="30" customWidth="1"/><col min="3" max="33" width="4.6" customWidth="1"/></cols><sheetData>'+rows+'</sheetData><mergeCells count="'+mg.length+'">'+mg.map(function(q){ return '<mergeCell ref="'+q+'"/>'; }).join('')+'</mergeCells><printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="'+(brk.length?0:1)+'"/>'+(brk.length?'<rowBreaks count="'+brk.length+'" manualBreakCount="'+brk.length+'">'+brk.map(function(q){ return '<brk id="'+q+'" max="16383" man="1"/>'; }).join('')+'</rowBreaks>':'')+(md.length?'<drawing r:id="rId1"/>':'')+'</worksheet>',md,anc];
  });
  return xlPack(sh,sty);
}
/* 시트들을 엑셀 파일 하나로. sh = [[이름, 시트 XML, 사진들, 사진 위치 XML, 반복해서 인쇄할 줄]] */
function xlPack(sh,sty){
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS='http://schemas.openxmlformats.org/', R=NS+'officeDocument/2006/relationships', x=esc;
  var P=NS+'package/2006/', MT='application/vnd.openxmlformats-officedocument.spreadsheetml.', DR=NS+'drawingml/2006/', ex=[], no=0, seen=[], relx=function(a){ return X+'<Relationships xmlns="'+P+'relationships">'+a.map(function(q,i){ return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/'+q[0]+'" Target="'+q[1]+'"/>'; }).join('')+'</Relationships>'; };
  sh.forEach(function(s,i){ if(!s[2].length) return; i++; ex.push(['xl/worksheets/_rels/sheet'+i+'.xml.rels',relx([['drawing','../drawings/drawing'+i+'.xml']])],['xl/drawings/drawing'+i+'.xml',X+'<xdr:wsDr xmlns:xdr="'+DR+'spreadsheetDrawing" xmlns:a="'+DR+'main" xmlns:r="'+R+'">'+s[3]+'</xdr:wsDr>']);
    ex.push(['xl/drawings/_rels/drawing'+i+'.xml.rels',relx(s[2].map(function(p){ var i=seen.indexOf(p)+1; if(!i){ i=++no; seen.push(p); ex.push(['xl/media/image'+i+'.jpeg',p.b]); } return ['image','../media/image'+i+'.jpeg']; }))]); });
  return new Blob([zipStore([['[Content_Types].xml',X+'<Types xmlns="'+P+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="'+MT+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+MT+'styles+xml"/>'+sh.map(function(s,i){ return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+MT+'worksheet+xml"/>'+(s[2].length?'<Override PartName="/xl/drawings/drawing'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>':''); }).join('')+'</Types>'],
    ['_rels/.rels',X+'<Relationships xmlns="'+P+'relationships"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml',X+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+R+'"><sheets>'+sh.map(function(s,i){ return '<sheet name="'+x(s[0])+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'; }).join('')+'</sheets>'+(sh.some(function(s){ return s[4]; })?'<definedNames>'+sh.map(function(s,i){ return s[4]?'<definedName name="_xlnm.Print_Titles" localSheetId="'+i+'">\''+x(s[0])+'\'!'+s[4]+'</definedName>':''; }).join('')+'</definedNames>':'')+'</workbook>'],
    ['xl/_rels/workbook.xml.rels',X+'<Relationships xmlns="'+P+'relationships">'+sh.map(function(s,i){ return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'; }).join('')+'<Relationship Id="rId'+(sh.length+1)+'" Type="'+R+'/styles" Target="styles.xml"/></Relationships>'],['xl/styles.xml',sty]].concat(sh.map(function(s,i){ return ['xl/worksheets/sheet'+(i+1)+'.xml',s[1]]; }),ex))],{type:MT+'sheet'});
}
function fkLines(s,n){ return String(s).split('\n').reduce(function(a,l){ var w=0; for(var i=0;i<l.length;i++) w+=l.charCodeAt(i)>255?2:1.1; return a+Math.max(1,Math.ceil(w/n)); },0); }

/* =====================================================================
   CSA 현황 (현장 앱): 창고 목록 → 창고를 누르면 배치도 → 칸에서 바로 입고·이동·상태 변경·반출
   · 창고 이름과 CSA 번호, 기타 재고 표는 모두 시트에 있고 코드에는 넣지 않음 (공개 저장소)
   · 앱이 원본임. 관리자는 완성된 일일재고 엑셀을 내려받고, PC에서 고친 엑셀은 다시 올려 반영할 수 있음
   ===================================================================== */
/* 쉽게 옮기기: CSA를 누르고 놓을 자리를 누르면 끝. csAsk: 되묻는 중, csUd: 되돌리기, csF: 창고 안 번호 검색, csPre: 공정에서 회수해 와서 놓을 자리를 고르는 중인 요청 */
var csPre=null, csAsk=null, csUd=null, csF='';
var cs=null, csTab='map', csArea=null, csMv=null, csSt='', csQ='', csDay='', csLog=null, csSeq=0;
ICON.csa='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="8" height="7" rx="1.2"/><rect x="13" y="4" width="8" height="7" rx="1.2"/><rect x="3" y="13" width="8" height="7" rx="1.2"/><path d="M17 13v7M13.5 16.5h7" stroke-linecap="round"/></svg>';
setInterval(function(){ if(D&&route==='csa'&&cs&&document.visibilityState==='visible'&&!document.querySelector('.modal')) csLoad(false); },30000);
function renderCsa(){ if(!cs) try{ var o=JSON.parse((shellBox().getItem('csa_last')||'null').replace(/하역/g,'하차').replace(/상역/g,'상차')); if(o&&o.ready&&o.items){ cs=o; cs.day=nowAt().slice(0,10); csJ.forEach(csAgain); } }catch(e){} if(cs) csDraw(); else $('main').innerHTML='<div class="page-h"><h1>'+esc(csTab==='map'&&csArea||'CSA 현황')+'</h1></div><div class="card empty">불러오는 중…</div>'; if(csTab==='log'&&!csLog) csLogLoad(); if(csTab==='out') csOutLoad(); if(csTab==='new'){ if(can('users')) csNewLoad(); else csTab='map'; } csLoad(true); }
function csLoad(show){ if(csJ.length||csRqB) return Promise.resolve(); var q=++csSeq;
  return call('getCsa',token).then(function(r){ if(!D||q!==csSeq) return; if(!r.ok){ if(show) toast(r.message); return; } var same=cs&&JSON.stringify(cs)===JSON.stringify(r); cs=r; if(D&&r.ready) D.csaReq=csRq().length; if(!same&&r.ready) try{ shellBox().setItem('csa_last',JSON.stringify(r)); }catch(e){} if(csArea&&!(r.areas||[]).some(function(a){ return a.n===csArea; })) csArea=null; if(csMv){ var x=csGet(csMv); if(!x) csMv=null; } if(route==='csa'&&!same&&!(document.activeElement&&/^cs(Q|Fq)$/.test(document.activeElement.id))) csDraw(); })
    .catch(function(){ if(q!==csSeq||route!=='csa'||!show) return; if(cs) toast('인터넷 연결을 확인해 주십시오.'); else $('main').innerHTML='<div class="page-h"><h1>CSA 현황</h1></div><div class="card empty">불러오지 못했습니다. 인터넷 연결을 확인해 주십시오.</div>'; }); }
function csGet(id){ return cs.items.filter(function(x){ return x.id===id; })[0]; }
function csCol(n){ var s=(cs.st||[]).filter(function(x){ return x.n===n; })[0]; return /^#[0-9A-F]{6}$/i.test(s&&s.c)?s.c:'#E3E6EB'; }
function csInk(c){ var n=parseInt(c.slice(1),16); return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000<140?'#fff':'#1B1F28'; }
function csSty(n){ var c=csCol(n); return 'background:'+c+';color:'+csInk(c); }
function csChip(n){ return '<i class="cs-c" style="'+csSty(n)+'">'+esc(n||'상태 없음')+'</i>'; }
/* 상·하차: 마지막 표시를 배치도와 창고 위쪽에 보여 줌 */
function csWhen(at){ return at.slice(0,10)===cs.day?'오늘 '+at.slice(11):+at.slice(5,7)+'월 '+ +at.slice(8,10)+'일 '+at.slice(11); }
function csDk(k,sm){ return '<i class="cs-k '+(k==='하차'?'dn':'up')+(sm?' s':'')+'">'+esc(k)+'</i>'; }
function csLastHtml(n){ var o=(cs.last||{})[n]||{}, L=['하차','상차'].map(function(k){ return o[k]; }).filter(Boolean).sort(function(a,b){ return a.at<b.at?1:-1; }); if(!L.length) return '';
  return '<div class="card cs-ls">'+L.map(function(q){ var x=csGet(q.id); return '<button data-lk="'+esc(q.id)+'"'+(x?'':' disabled')+'><span class="a">'+csDk(q.k)+'마지막</span><b>'+esc(q.no)+'</b><small>'+esc((!x?'반출됨':x.area+' '+x.slot===q.loc?x.slot+'칸':'지금은 '+x.area+' '+x.slot)+' · '+q.who)+'</small><small>'+esc(csWhen(q.at))+'</small></button>'; }).join('')+'</div>'; }
function csDkPick(){ return '<label class="f">상·하차 (선택)</label><div class="cs-dk" id="cfD">'+['하차','상차'].map(function(k){ return '<button type="button" data-v="'+k+'" aria-pressed="false">'+k+'</button>'; }).join('')+'</div>'; }
function csDkBind(){ var v='', L=$('cfD').querySelectorAll('button'); L.forEach(function(b){ b.onclick=function(){ v=v===b.dataset.v?'':b.dataset.v; L.forEach(function(q){ q.classList.toggle('on',q.dataset.v===v); q.setAttribute('aria-pressed',q.dataset.v===v); }); }; }); return function(){ return v; }; }
function csWas(x){ return [x.area,x.slot,x.st].join('|'); }
function csDraw(){
  if(csDg){ csDgR=true; return; }   // 끄는 중에는 다시 그리지 않음
  if(csMv&&!csGet(csMv)) csMv=null; if(csAsk&&(csTab!=='map'||csAsk.area!==csArea||(csAsk.k==='swap'?csMv!==csAsk.a||!csGet(csAsk.b):cs.items.some(function(x){ return x.area===csArea&&x.slot===csAsk.slot; })))) csAsk=null;
  var adm=can('users'), M=$('main'), y=window.scrollY, h='<div class="page-h"><h1>'+(csTab==='map'&&csArea?'<button class="cs-bk" id="csB" aria-label="창고 목록">‹</button>'+esc(csArea):'CSA 현황')+'</h1>'+(csTab==='map'&&csArea&&adm&&!csMv&&!csPre?'<button class="btn sm ghost" id="csG">구역 설정</button>':'')+'</div>';
  if(!cs.ready){ M.innerHTML=h+'<div class="card empty">'+(adm?'지금 쓰시는 일일재고 엑셀을 한 번 올리면 창고 배치도가 만들어집니다.<br><button class="btn" id="csU" style="margin-top:14px">엑셀로 배치도 만들기</button>':'관리자가 배치도를 준비하고 있습니다.')+'</div>'; if($('csU')) $('csU').onclick=csUpload; return; }
  if((!csArea&&!csMv&&!csPre)||csTab!=='map') h+='<div class="seg" style="margin-bottom:12px"><button data-ct="map" class="'+(csTab==='map'?'on':'')+'">창고</button><button data-ct="out" class="'+(csTab==='out'?'on':'')+'">반출 기록</button><button data-ct="log" class="'+(csTab==='log'?'on':'')+'">변경 기록</button>'+(adm?'<button data-ct="new" class="'+(csTab==='new'?'on':'')+'">신규</button>':'')+'</div>';
  if(adm&&csTab==='map'&&!csArea&&!csMv&&!csPre) h+='<div class="cs-a cs-a3"><button class="btn" id="csX">엑셀 받기</button><button class="btn ghost" id="csU">엑셀 올리기</button><button class="btn ghost" id="csN">구역 추가</button></div>';
  h+=csTab==='log'?csLogHtml():csTab==='out'?csOutHtml():csTab==='new'&&adm?csNewHtml():csArea?csMapHtml():csHomeHtml();
  if(csTab==='map'&&(csArea||csMv||csPre)){ var hi=h.indexOf('</div>',h.indexOf('</h1>'))+6; h=h.slice(0,hi)+csEzBar()+h.slice(hi); }
  M.innerHTML=h; window.scrollTo(0,y); csZoomBind();
  M.querySelectorAll('[data-ct]').forEach(function(b){ b.onclick=function(){ csTab=b.dataset.ct; if(csTab==='log'){ csMv=null; csLog=null; csDay=cs.day; csLogLoad(); } if(csTab==='out'){ csMv=null; csOutLoad(); } if(csTab==='new'){ csMv=null; csNewLoad(); } csDraw(); }; });
  if($('csB')) $('csB').onclick=function(){ csArea=null; csF=''; csSt=''; csDraw(); window.scrollTo(0,0); };
  if($('csU')) $('csU').onclick=csUpload; if($('csX')) $('csX').onclick=function(){ csDown(cs.day,this); }; if($('csN')) $('csN').onclick=function(){ csAreaForm(); }; if($('csG')) $('csG').onclick=function(){ csAreaForm(cs.areas.filter(function(a){ return a.n===csArea; })[0]); };
  M.querySelectorAll('[data-ca]').forEach(function(b){ b.onclick=function(){ csArea=b.dataset.ca; csDraw(); window.scrollTo(0,0); }; });
  M.querySelectorAll('[data-cs]').forEach(function(b){ b.onclick=function(){ csSt=csSt===b.dataset.cs?'':b.dataset.cs; csDraw(); }; });
  M.querySelectorAll('[data-ci]').forEach(function(b){ b.onclick=function(){ if(csMv){ if(b.dataset.ci!==csMv) toast('빈칸을 선택해 주십시오.'); return; } csOpenItem(csGet(b.dataset.ci)); }; });
  M.querySelectorAll('[data-ce]').forEach(function(b){ b.onclick=function(){ if(csMv) csMoveTo(csGet(csMv),csArea,b.dataset.ce); else csIn(csArea,b.dataset.ce); }; });
  M.querySelectorAll('[data-lk]').forEach(function(b){ b.onclick=function(){ if(!csMv) csOpenItem(csGet(b.dataset.lk)); }; });
  if($('csQ')) $('csQ').oninput=function(){ csQ=this.value; if(csNoFix(csQ)) csOutLoad(); $('csL').innerHTML=csListHtml(); csListBind(); }; csListBind();
  M.querySelectorAll('[data-sk]').forEach(function(b){ b.onclick=function(){ csStkForm(csStk(cs.stock)[+b.dataset.sk]); }; });
  csEzBind(M); csRqBind(); if(csTab==='log') csLogBind(); if(csTab==='out') csOutBind(); if(csTab==='new'&&adm) csNewBind();
}
/* 창고의 빈자리 수 */
function csFree(a){ var ds=csDoors(a), n=0, c, r; for(r=1;r<=a.rows;r++) for(c=0;c<a.cols;c++) if(!csDoorAt(ds,c,r)) n++; return Math.max(0,n-cs.items.filter(function(x){ return x.area===a.n; }).length); }
function csHomeHtml(){
  var tot={}, max=0, go=csMv||csPre; cs.items.forEach(function(x){ tot[x.st]=(tot[x.st]||0)+1; });
  return (go?'':csRqHtml()+'<div class="org-tools"><input id="csQ" type="search" placeholder="CSA 번호 검색" autocomplete="off" autocapitalize="characters" value="'+esc(csQ)+'"></div><div id="csL">'+csListHtml()+'</div>')+
    '<div class="cs-w">'+cs.areas.map(function(a){ var L=cs.items.filter(function(x){ return x.area===a.n; }); return '<button data-ca="'+esc(a.n)+'"'+(L.length?'':' class="z"')+'><span><b>'+esc(a.n)+'</b>'+(a.xl===false?'<small>엑셀에 안 넣음</small>':'')+'</span>'+(go?'<em>'+csFree(a)+'<small>칸 비었음</small></em>':(function(n){ return n?'<i class="cs-rn">요청 '+n+'</i>':''; })(L.filter(function(x){ return csRqOf(x.no).length; }).length)+'<em>'+L.length+'<small>대</small></em>')+'</button>'; }).join('')+'</div>'+
    (go?'':'<div class="card"><h2>상태별 <span class="muted" style="font-size:15px;font-weight:600">전체 '+cs.items.length+'대</span></h2><div class="cs-sum">'+cs.st.filter(function(s){ return tot[s.n]; }).map(function(s){ return '<button data-cl="'+esc(s.n)+'"><i style="background:'+csCol(s.n)+'"></i><span>'+esc(s.n)+'</span><b>'+(tot[s.n]||0)+'</b></button>'; }).join('')+(tot['']?'<div><i></i><span>상태 없음</span><b>'+tot['']+'</b></div>':'')+'</div></div>'+(cs.stock&&cs.stock.length?'<h2 class="cs-sh">기타 재고</h2><div class="cs-sks">'+csStkHtml()+'</div>':''));
}
function csListHtml(){ var q=csNoFix(csQ); if(!q) return ''; var L=cs.items.filter(function(x){ return x.no.indexOf(q)>=0; });
  var O=(csOuts||[]).filter(function(x){ return x.no.indexOf(q)>=0&&!csGet(x.cid); });   // 이미 나간 것도 찾아 줌
  return (L.length?'<div class="card cs-li">'+L.slice(0,30).map(csLine).join('')+'</div>':O.length?'':'<div class="card empty">'+(csOuts?'보관 중이거나 반출한 CSA 중에 없습니다.':'보관 중인 CSA에는 없습니다. 반출 기록을 찾는 중입니다.')+'</div>')+(O.length?'<div class="card cs-ou"><h2>반출됨</h2>'+O.slice(0,20).map(function(x){ return csOutRow(x,true); }).join('')+'</div>':''); }
function csLine(x){ return '<button data-cq="'+esc(x.id)+'"><b>'+esc(x.no)+'</b><span>'+esc(x.area+' '+x.slot)+'</span>'+(x.dock?csDk(x.dock.k,1):'')+csChip(x.st)+'</button>'; }
function csListBind(){ csOutOpen(); document.querySelectorAll('#main [data-cq]').forEach(function(b){ b.onclick=function(){ var x=csGet(b.dataset.cq); if(csMv) return; csOpenItem(x); }; });
  document.querySelectorAll('#main [data-cl]').forEach(function(b){ b.onclick=function(){ var n=b.dataset.cl, L=cs.items.filter(function(x){ return x.st===n; }); if(!L.length) return; var m=modal('<h2>'+esc(n)+' '+L.length+'대</h2><div class="cs-li">'+L.map(csLine).join('')+'</div>'); m.el.querySelectorAll('[data-cq]').forEach(function(q){ q.onclick=function(){ m.close(); csOpenItem(csGet(q.dataset.cq)); }; }); }; }); }
/* 문·시설 표시: 'F1:F2, A4:D4=게시판, 위A=출입문, 우1:우2=셔터문' → [{t, c1, c2, r1, r2}]. 위는 0번 줄, 아래는 마지막 다음 줄, 좌는 -1칸, 우는 마지막 다음 칸 */
function csDoors(a){
  var L=[]; String(a.door||'').split(/[,\n]+/).forEach(function(t){ t=t.trim(); if(!t) return; if(t.indexOf('=')<0) t.split(/\s+/).forEach(function(q){ L.push(q); }); else L.push(t); });
  return L.map(function(t){ var k=t.indexOf('='), p=(k<0?t:t.slice(0,k)).trim().split(':'), f=function(q){ var m=q.trim().match(/^(위|아래|좌|우)?([A-Z]?)(\d*)$/)||[]; return [m[1]||'',m[2]?m[2].charCodeAt(0)-65:0,+m[3]||0]; }, x=f(p[0]), y=f(p[1]||p[0]), s=x[0], o={t:k<0?'출입문':t.slice(k+1).trim(),c1:x[1],c2:y[1],r1:x[2],r2:y[2]};
    if(s==='위') o.r1=o.r2=0; if(s==='아래') o.r1=o.r2=a.rows+1; if(s==='좌') o.c1=o.c2=-1; if(s==='우') o.c1=o.c2=a.cols; return o; });
}
function csNoSp(no){ var m=String(no).match(/^([A-Z]?)(\d+)(.*)$/); return m?(m[1]?'<b class="p">'+esc(m[1])+'</b>':'')+'<b'+(m[2].length>4?' class="ln"':'')+'>'+m[2]+'</b>'+(m[3]?'<b class="p">'+esc(m[3])+'</b>':''):esc(no); }
function csDoorAt(L,c,r){ return L.filter(function(d){ return c>=d.c1&&c<=d.c2&&r>=d.r1&&r<=d.r2; })[0]; }
function csMapHtml(){
  var a=cs.areas.filter(function(x){ return x.n===csArea; })[0], by={}, sum={}, c, r; cs.items.forEach(function(x){ if(x.area===a.n){ by[x.slot]=x; sum[x.st]=(sum[x.st]||0)+1; } });
  var L=function(i){ return String.fromCharCode(65+i); }, h='', st='<div class="filters cs-f">'+cs.st.filter(function(s){ return sum[s.n]; }).map(function(s){ return '<button data-cs="'+esc(s.n)+'" class="'+(csSt===s.n?'on':'')+'"><i style="background:'+csCol(s.n)+'"></i>'+esc(s.n)+' '+sum[s.n]+'</button>'; }).join('')+'</div>';
  var here=cs.items.filter(function(x){ return x.area===a.n; }).length;
  h+='<div class="cs-zr"><p><b>'+here+'대</b></p><div class="cs-z"><button id="czO" aria-label="축소">−</button><button id="czF">전체 보기</button><button id="czI" aria-label="확대">＋</button><button id="czX">'+(csFull?'닫기':'크게 보기')+'</button>'+'</div></div>';
  var ds=csDoors(a), has=function(f){ return ds.some(f)?1:0; }, lf=has(function(d){ return d.c1<0; }), rt=has(function(d){ return d.c1>=a.cols; }), up=has(function(d){ return d.r1<1; }), dn=has(function(d){ return d.r1>a.rows; }), at=function(c,r,c2,r2){ return 'grid-column:'+(c+2+lf)+(c2>c?'/'+(c2+3+lf):'')+';grid-row:'+(r+1+up)+(r2>r?'/'+(r2+2+up):''); }, W='var(--w,52px)', cl=[]; for(c=0;c<a.cols;c++) cl.push(c%5===4&&c<a.cols-1?'calc('+W+' + var(--k,7px))':W); if(lf) cl.unshift('calc('+W+' * .7)'); if(rt) cl.push('calc('+W+' * .7)');
  var g5=function(c,r){ return (c%5===4&&c>=0&&c<a.cols-1?' x5':'')+(r%5===0&&r>0&&r<a.rows?' y5':''); };
  h+='<div class="card cs-m'+(csMv||csPre?' mv':'')+'" id="csM" data-n="'+(a.cols+(lf+rt)*.7)+'" data-r="'+(a.rows+up+dn)+'" style="--c:'+cl.join(' ')+'"><span class="k" style="grid-column:1;grid-row:1"></span>'; for(c=0;c<a.cols;c++) h+='<span class="t'+g5(c,0)+'" style="grid-column:'+(c+2+lf)+';grid-row:1">'+L(c)+'</span>';
  ds.forEach(function(d){ h+='<div class="dr'+g5(d.c2,d.r2)+(d.r2-d.r1>d.c2-d.c1?' v':'')+(d.c1<0||d.c1>=a.cols?' sd':'')+'" style="'+at(d.c1,d.r1,d.c2,d.r2)+'">'+esc(d.t)+'</div>'; });
  for(r=1;r<=a.rows;r++){ h+='<span class="l'+g5(-1,r)+'" style="grid-column:1;grid-row:'+(r+1+up)+'">'+r+'</span>'; for(c=0;c<a.cols;c++){ if(csDoorAt(ds,c,r)) continue; var k=L(c)+r, x=by[k], z5=g5(c,r), ps=at(c,r); h+=x?'<button data-ci="'+esc(x.id)+'" class="'+(csSt&&csSt!==x.st?'dim':'')+(csMv===x.id?' me':'')+(csRqOf(x.no).length?' rq':'')+z5+'" style="'+ps+';'+csSty(x.st)+'" aria-label="'+esc(k+' '+x.no+' '+x.st+(x.dock?' '+x.dock.k:''))+'"><s>'+csNoSp(x.no)+(x.dock?'<q class="'+(x.dock.k==='하차'?'dn':'up')+'">'+x.dock.k+'</q>':'')+'</s>'+(x.memo?'<u></u>':'')+'</button>':'<button data-ce="'+k+'" class="em'+z5+'" style="'+ps+'" aria-label="'+k+' 빈칸"><s>'+(csMv||csPre?'여기':'＋')+'</s></button>'; } }
  return h+'</div>'+(csMv||csPre||!cs.items.some(function(x){ return x.area===a.n&&csRqOf(x.no).length; })?'':'<p class="cs-rl">빨간 테두리는 작업 요청이 있는 CSA입니다.</p>')+(csMv||csPre?'':csLastHtml(a.n))+st+'<p class="muted" style="margin-top:10px;line-height:1.6">'+(matchMedia('(pointer:coarse)').matches?'CSA를 꾹 눌러 끌어도':'CSA를 마우스로 끌어도')+' 옮겨집니다. 새 CSA는 빈칸을 눌러 등록합니다.</p>';
}
/* 배치도 확대·축소: 칸 너비(px)를 구역마다 기억. 버튼, 두 손가락, Ctrl+휠. 글자가 안 보일 만큼 작으면 누른 자리를 확대함 */
var csZ={}, csPos={}, csFull=false;
function csZoomBind(){
  var M=$('csM'); document.body.classList.toggle('cs-full',!!(M&&csFull)); if(!M){ csFull=false; return; } var n=+M.dataset.n, rn=+M.dataset.r, area=csArea, w;
  var ph=window.innerWidth<700, G=function(v){ return ph?(n>14||window.innerWidth<390&&n>11?2:3):v<30?2:5; }, X=function(v){ return ph?0:Math.floor(n/5)*(v<30?3:7); }, whole=false;   // ph: 핸드폰
  var fit=function(){ var cw=M.clientWidth-16-24, f=(cw-n*G(52)-X(52))/n; return f<30&&!ph?(cw-n*2-X(1))/n:f; };   // 가로가 모두 들어오는 너비
  var low=function(v){ var g=v<30?2:3, mh=csFull?M.clientHeight:Math.max(340,window.innerHeight-250); return Math.max(14,Math.min(54,v<30?v*1.5:v*.88,(mh-42-Math.floor(rn/5)*(v<30?3:7))/rn-g)); };   // 세로까지 모두 들어오는 높이
  var set=function(v,px,py,al){ var f=fit(), lo=Math.min(f,52), hi=Math.max(f,130), old=w, og=G(old), r=M.getBoundingClientRect(); whole=!!al; w=whole?f:Math.max(lo,Math.min(v,hi)); var g=G(w), k=old?(w+g)/(old+og):1, x=px==null?r.width/2:px-r.left, y=py==null?Math.min(r.height,window.innerHeight)/2:py-r.top, sx=(M.scrollLeft+x-24)*k-x+24, h=whole?low(w):ph&&w<44?Math.max(38,w*.9):w>f+1||csFull?w*.88:Math.min(w*.88,54), oh=parseFloat(M.style.getPropertyValue('--h'))||h, sy=(M.scrollTop+y-24)*(h+g)/(oh+og)-y+24;
    var st=M.style; st.setProperty('--w',Math.floor(w*10)/10+'px'); st.setProperty('--h',h+'px'); st.setProperty('--g',(whole&&g>3?'3px 5px':g+'px')); st.setProperty('--k',(ph?0:w<30?3:7)+'px'); var nr=w<40&&h>=30; st.setProperty('--f',(nr?Math.max(7.5,Math.min(12,(w-2)/2.55)):Math.max(6.5,Math.min(18,h*.62,w*(w<44?.245:.21))))+'px'); M.classList.toggle('nr',nr); M.classList.toggle('tiny',w<(ph?19.5:21)); M.classList.toggle('sm',w<40||h<30); M.classList.toggle('big',w>f+1||(!ph&&M.scrollHeight>window.innerHeight*.75));
    if(old){ M.scrollLeft=sx; M.scrollTop=sy; } csZ[area]=whole?'all':Math.abs(w-f)<.6?0:w; $('czO').disabled=whole||w<=lo+.5; $('czI').disabled=!whole&&w>=hi-.5; $('czF').disabled=whole||(M.scrollHeight<=M.clientHeight+2&&M.scrollWidth<=M.clientWidth+2); };
  var z=csZ[area], f0=fit(); if(z==='all'||(z==null&&csFull&&f0>=40)) set(0,null,null,true); else set(z==null?(f0<(ph?19.5:44)?52:f0):z||f0); var p=csPos[area]; if(p){ M.scrollLeft=p[0]; M.scrollTop=p[1]; } M.onscroll=function(){ csPos[area]=[M.scrollLeft,M.scrollTop]; };
  csDragBind(M);
  $('czO').onclick=function(){ set(w/1.3); }; $('czI').onclick=function(){ set(w*1.3); }; $('czF').onclick=function(){ set(0,null,null,true); };
  $('czX').onclick=function(){ csFull=!csFull; delete csZ[area]; delete csPos[area]; csDraw(); };
  M.addEventListener('click',function(e){ if(w>=(ph?19.5:30)) return; e.stopPropagation(); e.preventDefault(); set(60,e.clientX,e.clientY); },true);
  var d0=0, w0=0, dist=function(t){ return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY); };
  M.addEventListener('touchstart',function(e){ if(e.touches.length===2){ d0=dist(e.touches); w0=w; } },{passive:true});
  M.addEventListener('touchmove',function(e){ if(e.touches.length!==2||!d0) return; e.preventDefault(); set(w0*dist(e.touches)/d0,(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2); },{passive:false});
  M.addEventListener('touchend',function(e){ if(e.touches.length<2) d0=0; },{passive:true});
  M.addEventListener('wheel',function(e){ if(!e.ctrlKey) return; e.preventDefault(); set(w*(e.deltaY<0?1.12:1/1.12),e.clientX,e.clientY); },{passive:false});
}
(function(){ var t, W=window.innerWidth; window.addEventListener('resize',function(){ if(W===window.innerWidth) return; W=window.innerWidth; clearTimeout(t); t=setTimeout(function(){ if(D&&route==='csa'&&$('csM')&&!document.querySelector('.modal')) csDraw(); },200); }); })();
function csStBtn(v){ return '<div class="cs-st" id="cfS">'+cs.st.map(function(s){ return '<button type="button" data-v="'+esc(s.n)+'" class="'+(s.n===v?'on':'')+'" aria-pressed="'+(s.n===v)+'"><i style="background:'+csCol(s.n)+'"></i>'+esc(s.n)+'</button>'; }).join('')+'</div>'; }
function csStBind(set){ $('cfS').querySelectorAll('button').forEach(function(b){ b.onclick=function(){ set(b.dataset.v); $('cfS').querySelectorAll('button').forEach(function(q){ var on=q===b; q.classList.toggle('on',on); q.setAttribute('aria-pressed',on); }); }; }); }
function csSites(){ return '<datalist id="cfSl">'+cs.sites.map(function(s){ return '<option value="'+esc(s)+'">'; }).join('')+'</datalist>'; }
/* 저장: 화면을 먼저 바꾸고 서버에는 뒤에서 차례로 보냄 (서버 대답을 기다리면 몇 초씩 걸림).
   csJ = 아직 저장되지 않은 일. 인터넷이 끊기면 남겨 두고 다시 보내며, 서버가 거절하면 화면을 되돌리고 알림 */
var csJ=[], csBusy=false, csWait=0;
function csEnd(err,d,m,msg){
  var no=d.no!=null?csNoFix(d.no):null, x=d.id?csGet(d.id):null; if(d.id&&!x){ err.textContent='이미 반출되었거나 없는 CSA입니다.'; return; }
  if(no!=null&&!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(no)){ err.textContent='CSA 번호는 영문, 숫자, - 로 입력해 주십시오.'; return; }
  var dup=no!=null&&cs.items.filter(function(y){ return y!==x&&y.no===no; })[0]; if(dup){ err.textContent=no+'은(는) '+dup.area+' '+dup.slot+'에 이미 있습니다.'; return; }
  var j={cid:d.cid=d.cid||newCid(),d:d,no:no||x.no,user:D.user.name,t:Date.now(),mem:true}; csSeq++; csJ.push(j); csApply(d,x,no); csKeep(j); csMv=csPre=null; csUd=d.op==='out'?csOutUndo(d,j.no):null; m.close(); if(msg) toast(msg); if(route==='csa') csDraw(); csRun();
}
/* 방금 한 반출·불출 되돌리기. 아직 보내는 중이면 다 보낸 뒤에 */
function csOutUndo(d,no){ return {t:no+(d.site?' → '+d.site:' 반출'),f:function(){ csUd=null; csDraw(); toast(no+' 되돌리는 중입니다.'); var go=function(){ if(!D) return; if(csJ.length||csBusy){ setTimeout(go,400); return; }
  call('saveCsa',token,{op:'back',id:d.id}).then(function(r){ toast(r.ok?no+'을(를) '+r.loc+'(으)로 되돌렸습니다.':r.message); csOuts=null; csOt=0; csLoad(true); }).catch(function(){ toast('인터넷 연결을 확인한 뒤 반출 기록에서 되돌려 주십시오.'); }); }; go(); }}; }
function csApply(d,x,no){
  var at=new Date(Date.now()+324e5).toISOString().slice(0,16).replace('T',' '), who=D.user.name;
  if(d.op==='in'){ x={id:d.id='new_'+d.cid,no:no,area:d.area,slot:d.slot,st:d.st,memo:(d.memo||'').trim(),dock:null}; cs.items.push(x); }
  if(d.op==='multi'){ d.moves.map(function(q){ return [csGet(q.id),q]; }).forEach(function(q){ if(q[0]){ q[0].area=q[1].area; q[0].slot=q[1].slot; q[0].at=at; q[0].who=who; } }); return; }
  if(d.op==='move'){ x.area=d.area; x.slot=d.slot; if(d.st!=null) x.st=d.st; }
  if(d.op==='edit'){ x.st=d.st; x.memo=(d.memo||'').trim(); if(no) x.no=no; }
  if((d.op==='undock'||d.op==='del')&&x.dock) (cs.req||[]).filter(function(q){ return q.s==='완료'&&q.k===x.dock.k&&csSame(q.no,x.no); }).slice(-1).forEach(function(q){ q.s='대기'; });
  if(d.op==='undock'){ var o=(cs.last||{})[x.dock&&x.dock.loc.replace(/ [^ ]+$/,'')]; if(o&&o[x.dock.k]&&o[x.dock.k].id===x.id) delete o[x.dock.k]; x.dock=null; }
  var hit=d.dock||(d.op==='in'?'하차':''); if(hit) csRqOf(x.no).forEach(function(q){ if(q.k===hit){ if(d.op==='out'&&d.site) q.to=d.site; q.s='완료'; q.done=at; q.who=who; } });
  if(d.dock){ x.dock={k:d.dock,loc:x.area+' '+x.slot,at:at,who:who}; cs.last=cs.last||{}; (cs.last[x.area]=cs.last[x.area]||{})[d.dock]=Object.assign({id:x.id,no:x.no},x.dock); }
  if(d.op!=='dock'&&d.op!=='undock'){ x.at=at; x.who=who; }
  if(d.op==='del') Object.keys(cs.last||{}).forEach(function(n){ ['하차','상차'].forEach(function(k){ var o=cs.last[n][k]; if(o&&o.id===x.id) delete cs.last[n][k]; }); });
  if(d.op==='out'||d.op==='del') cs.items=cs.items.filter(function(y){ return y!==x; });
}
/* 보내기 전까지 휴대폰에 보관: 인터넷이 끊긴 채 앱이 꺼져도 다음에 열 때 이어서 보냄 */
function csDb(fn){ return window.SAMPLE?Promise.resolve([]):ptDb(fn,'fuelcell_csa'); }
function csKeep(j){ csDb(function(s){ return s.put({cid:j.cid,d:j.d,no:j.no,user:j.user,t:j.t}); }).then(function(){ j.mem=false; if(csJ.indexOf(j)<0) csDrop(j); csBar(); }).catch(function(){}); }
function csDrop(j){ csDb(function(s){ return s.delete(j.cid); }).catch(function(){}); }
function csQLoad(){
  if(!FIELD||!D||!can('hazard')) return; csJ.forEach(function(j){ j.ex=false; });
  csDb(function(s){ return s.getAll(); }).then(function(L){ if(!D) return;
    L=(L||[]).filter(function(q){ return q.user===D.user.name&&!csJ.some(function(j){ return j.cid===q.cid; }); }).sort(function(a,b){ return a.t-b.t; });
    if(L.length){ csSeq++; L.forEach(function(j){ j.t=Date.now(); csJ.push(j); csAgain(j); }); if(cs&&route==='csa'&&!document.querySelector('.modal')) csDraw(); } csRun(); }).catch(function(){});
}
/* 지난번 배치도 위에 아직 보내지 않은 일을 다시 얹음 */
function csAgain(j){ if(!cs||!cs.items) return; var x=j.d.op==='in'?null:csGet(j.d.id); if(j.d.op==='in'?!cs.items.some(function(y){ return y.no===j.no; }):x) csApply(j.d,x,j.d.no!=null?j.no:null); }
function csSend(L){ return L.length===1?call('saveCsa',token,L[0].d).then(function(r){ return {ok:true,list:[r]}; }):call('saveCsaAll',token,L.map(function(j){ return j.d; })); }
function csRun(){
  csBar(); if(!csJ.length||csBusy||!D) return; csBusy=true; clearTimeout(csWait); var L=csJ.slice(0,30);   // 밀린 것은 한 번에 보냄
  csSend(L).then(function(o){ csBusy=false; if(csJ[0]!==L[0]) return csRun();
    var R=o.ok?o.list:L.map(function(){ return o; }), again=0; if(R[0]&&R[0].expired){ L.forEach(function(j){ j.ex=true; }); csBar(); return; }   // 로그인이 만료되면 버리지 않고 두었다가 다시 로그인하면 보냄
    L.forEach(function(j,i){ var r=R[i]||{skip:true}; if(again||r.skip||csJ.indexOf(j)<0) return;
      if(!r.ok&&/^서버 오류/.test(r.message||'')&&(j.n=(j.n||0)+1)<4){ again=1; return; }
      if(r.ok){ csJ.splice(csJ.indexOf(j),1); csDrop(j); if(j.d.op==='in'&&r.id) csSwap(j.d.id,String(r.id)); if(j.d.op==='out'){ csOt=0; if(csTab==='out'||csNoFix(csQ)) csOutLoad(); } } else csFail(j,r); });
    csBar(); if(again) csWait=setTimeout(csRun,2000); else if(csJ.length) csRun(); else csLoad(true).then(csTell);
  }).catch(function(){ csBusy=false; if(csJ[0]!==L[0]) return csRun(); L[0].off=(L[0].off||0)+1; csBar(); csWait=setTimeout(csRun,Math.min(15000,1500*L[0].off)); });
}
/* 새로 적은 CSA의 임시 번호를 서버가 준 번호로 바꿈 */
function csSwap(a,b){ if(!cs) return; if(csMv===a) csMv=b; if(csAsk&&csAsk.a===a) csAsk.a=b; if(csAsk&&csAsk.b===a) csAsk.b=b; cs.items.forEach(function(x){ if(x.id===a) x.id=b; }); csJ.forEach(function(j){ var h=j.d.id===a; if(h) j.d.id=b; (j.d.moves||[]).forEach(function(q){ if(q.id===a){ q.id=b; h=true; } }); if(h) csKeep(j); }); Object.keys(cs.last||{}).forEach(function(n){ ['하차','상차'].forEach(function(k){ var o=cs.last[n][k]; if(o&&o.id===a) o.id=b; }); }); if(csMv===a) csMv=b; if(route==='csa'&&!(document.activeElement&&/^cs(Q|Fq)$/.test(document.activeElement.id))) csDraw(); }
/* 거절된 일: 같은 CSA의 뒷일도 빼고, 나머지 저장이 끝나 화면을 되돌린 다음 알림 */
var csBad=[], csBarT=0;
function csFail(j,r){ csUd=null; var id=j.d.id; csJ=csJ.filter(function(q){ if(q.d.id!==id) return true; csDrop(q); return false; }); csBad.push([j,r]); }
/* 거절되었어도 이미 그대로 되어 있으면(먼저 보낸 것이 저장된 경우) 알리지 않음 */
function csDone(j){ var d=j.d, x=cs&&cs.items&&cs.items.filter(function(y){ return y.no===j.no; })[0]; if(!cs||!cs.items) return false; if(d.op==='out'||d.op==='del') return !x; if(!x||(d.op!=='in'&&d.op!=='move')) return false; return x.area===d.area&&x.slot===d.slot&&(d.st==null||x.st===d.st); }
function csTell(){
  if(!csBad.length) return; if(!D){ csBad=[]; return; } if(csJ.length) return; if(document.querySelector('.modal')){ setTimeout(csTell,400); return; }
  var q=csBad.shift(), j=q[0], r=q[1]; if(csDone(j)){ csTell(); return; }
  if(r.dup&&cs&&route==='csa'&&csTab==='map'&&!cs.items.some(function(x){ return x.area===j.d.area&&x.slot===j.d.slot; })) csIn(j.d.area,j.d.slot,Object.assign({msg:r.message},j.d));
  else modal('<h2>'+esc(j.no)+' 저장 안 됨</h2><p class="kinfo" style="font-size:16px;line-height:1.6">'+esc(r.message||'다시 시도해 주십시오.')+'</p><div class="acts"><button class="btn" data-close>확인</button></div>');
  if(csBad.length) setTimeout(csTell,400);
}
/* 보통 때는 보이지 않고, 6초가 넘게 걸리거나 인터넷이 끊겼을 때만 보임 (CSA 저장과 뒤에서 등록 공용) */
function csBar(){
  var b=$('csBar'), L=[csJ[0],bgJ[0]].filter(Boolean), n=csJ.length+bgJ.length; clearTimeout(csBarT); if(!L.length||!D){ if(b) b.remove(); return; }
  var off=L.some(function(j){ return j.off; }), ex=L.some(function(j){ return j.ex; }), t0=Math.min.apply(null,L.map(function(j){ return j.t; })), keep=!csJ.concat(bgJ).some(function(j){ return j.mem; });
  if(!off&&!ex&&Date.now()-t0<6000){ if(b) b.remove(); csBarT=setTimeout(csBar,6050-(Date.now()-t0)); return; }
  if(!b){ b=document.createElement('div'); b.id='csBar'; b.setAttribute('role','status'); document.body.appendChild(b); }
  b.className=off||ex?'off':''; b.innerHTML=ex?'<span>로그인이 만료되어 '+n+'건을 보내지 못했습니다. 다시 로그인하면 이어서 보냅니다.</span>':off?'<span>인터넷 연결이 약해 '+n+'건이 아직 저장되지 않았습니다. '+(keep?'휴대폰에 보관했다가 연결되면 보냅니다.':'앱을 닫지 마십시오.')+'</span><button id="csRe">다시 보내기</button>':'<span>'+(bgJ.length?'등록 중':'저장 중')+(n>1?' '+n+'건':'')+'</span>';
  if($('csRe')) $('csRe').onclick=function(){ csRun(); bgRun(); };
}
/* 앱을 내리거나 닫을 때 남은 것을 모두 보냄. 같은 저장이 두 번 가도 서버가 한 번만 저장함 */
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden'&&D&&csJ.length) csSend(csJ.slice(0,30)).catch(function(){}); });
window.addEventListener('online',function(){ if(csJ.length) csRun(); });
window.addEventListener('beforeunload',function(e){ if(D&&(xcBusy()||csJ.concat(bgJ).some(function(j){ return j.mem; })||[].some.call(document.querySelectorAll('.modal'),function(m){ return m.bkDirty; }))){ e.preventDefault(); e.returnValue=''; } });
/* 번호 앞의 #은 예전 엑셀에서 번호가 날짜로 바뀌지 않게 붙인 글자라서 뗌 */
function csNoFix(v){ return String(v==null?'':v).toUpperCase().replace(/\s+/g,'').replace(/^#+/,''); }
/* CSA 번호 입력: 앞 글자(K·C·없음)와 자주 쓰는 끝 글자는 누르고 숫자만 적음. 번호 전체를 적거나 붙여 넣어도 알아서 나눔 */
var CSPRE=['K','C',''];
function csCore(no){ return String(no).replace(/^[A-Z]/,'').replace(/[A-Z]+$/,''); }
function csNoHtml(){
  var n={}; cs.items.forEach(function(x){ var m=x.no.match(/\d([A-Z]{1,3})$/); if(m) n[m[1]]=(n[m[1]]||0)+1; });
  var L=Object.keys(n).sort(function(a,b){ return n[b]-n[a]; }).slice(0,3);
  return '<label class="f" for="cfN">CSA 번호</label><div class="hz-s cs-p" id="cfP">'+CSPRE.map(function(p){ return '<button type="button" data-p="'+p+'">'+(p||'없음')+'</button>'; }).join('')+'</div><div class="cs-nr"><input class="inp cs-no" id="cfN" maxlength="19" inputmode="numeric" autocomplete="off" autocapitalize="characters" placeholder="숫자만 입력"><button type="button" class="btn ghost" id="cfKb">글자 자판</button></div>'+
    (L.length?'<div class="hz-s cs-p" id="cfX"><span>끝 글자</span>'+L.map(function(s){ return '<button type="button" data-s="'+esc(s)+'">'+esc(s)+'</button>'; }).join('')+'</div>':'')+'<div class="cs-pv" id="cfPv" aria-live="polite"></div>';
}
function csNoBind(no,skip,on){
  var i=$('cfN'), pre='K', sfx='', P=document.querySelectorAll('#cfP button'), F=document.querySelectorAll('#cfX button');
  var get=function(){ var v=csNoFix(i.value); return v?pre+v+(sfx&&v.slice(-sfx.length)!==sfx?sfx:''):''; };
  var draw=function(){ P.forEach(function(b){ b.classList.toggle('on',b.dataset.p===pre); b.setAttribute('aria-pressed',b.dataset.p===pre); }); F.forEach(function(b){ b.classList.toggle('on',b.dataset.s===sfx); b.setAttribute('aria-pressed',b.dataset.s===sfx); });
    var v=get(), k=csCore(v), at=function(x){ return esc(x.area+' '+x.slot); }, O=cs.items.filter(function(x){ return x.id!==skip; }), d=v&&O.filter(function(x){ return x.no===v; })[0], s=!d&&k.length>2&&O.filter(function(x){ return csCore(x.no)===k; })[0];
    $('cfPv').innerHTML=v?'저장될 번호 <b>'+esc(v)+'</b>'+(d?(on?'':'<em>이미 '+at(d)+'에 있는 번호입니다.</em>'):s?'<em>'+at(s)+'에 '+esc(s.no)+'가 있습니다. 같은 CSA인지 확인해 주십시오.</em>'+(on?'<button type="button" class="btn sm ghost" id="cfSame">같은 CSA입니다</button>':''):''):'';
    if($('cfSame')) $('cfSame').onclick=function(){ put(s.no); draw(); }; if(on) on(d||null); };
  var put=function(n){ sfx=''; pre=CSPRE.indexOf(n[0])>=0?n[0]:''; i.value=n.slice(pre.length); };
  var split=function(){ var h=/^\s*#/.test(i.value), m=i.value.toUpperCase().trim().replace(/^#+/,'').match(/^([A-Z])(.*)$/); if(!m){ if(h){ pre=''; i.value=csNoFix(i.value); } return; } if(CSPRE.indexOf(m[1])>=0){ pre=m[1]; i.value=m[2]; } else pre=''; };
  i.oninput=function(e){ if(!e.isComposing) split(); draw(); }; i.addEventListener('compositionend',function(){ split(); draw(); });
  P.forEach(function(b){ b.onclick=function(){ pre=b.dataset.p; draw(); i.focus(); }; }); F.forEach(function(b){ b.onclick=function(){ sfx=sfx===b.dataset.s?'':b.dataset.s; draw(); }; });
  $('cfKb').onclick=function(){ var t=i.inputMode==='numeric'; i.inputMode=t?'text':'numeric'; this.textContent=t?'숫자 자판':'글자 자판'; i.blur(); i.focus(); };
  if(no) put(no);
  draw(); get.draw=draw; get.put=put; return get;
}
function csIn(area,slot,pre){
  /* 한 가지 상태만 두는 창고(5대 이상)는 그 상태를 미리 골라 둠 */
  var A=cs.items.filter(function(x){ return x.area===area; }), one=A.length>4&&A.every(function(x){ return x.st===A[0].st; })?A[0].st:'';
  var st=one, own='', old=null, cid=newCid(), m=modal('<h2>'+esc(area)+' '+slot+'</h2>'+csNoHtml()+'<div id="cfO" aria-live="polite"></div><label class="f">상태</label>'+csStBtn(one)+'<div id="cfH"><label class="f" for="cfE">들어온 Site (선택)</label><input class="inp" id="cfE" list="cfSl" maxlength="40" autocomplete="off">'+csSites()+'<label class="f" for="cfM">메모 (선택)</label><input class="inp" id="cfM" maxlength="200"></div>'+csDkPick()+'<div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG">저장</button></div>',{locked:true});
  var dk=csDkBind(), pick=function(v){ st=v; $('cfS').querySelectorAll('button').forEach(function(b){ b.classList.toggle('on',b.dataset.v===v); }); }; csStBind(function(v){ st=own=v; });
  /* 이미 다른 칸에 있는 번호를 새로 적으면 그 CSA를 이 칸으로 옮김 (이전 칸은 비워짐) */
  var num=csNoBind('','',function(d){ if((d&&d.id)===(old&&old.id)&&(!d||csWas(d)===csWas(old))) return; old=d; $('hG').textContent=d?'이 자리로 옮기기':'저장'; $('cfH').style.display=d?'none':''; pick(own||(d?d.st:one));
    $('cfO').innerHTML=d?'<div class="cs-ow"><b>이미 등록된 CSA입니다</b><div class="cs-go"><span>'+esc(d.area)+'<b>'+d.slot+'</b></span><em>→</em><span>'+esc(area)+'<b>'+slot+'</b></span></div><p>이전 자리에서 빠지고 이 자리로 옮겨집니다.</p></div>':''; });
  if(pre){ num.put(pre.no); own=pre.st; if(pre.st) pick(pre.st); num.draw(); if(pre.dock) $('cfD').querySelector('[data-v="'+pre.dock+'"]').click(); $('cfE').value=pre.site||''; $('cfM').value=pre.memo||''; $('hE').textContent=pre.msg; } $('hX').onclick=function(){ m.close(); };
  $('hG').onclick=function(){ var no=num(); if(!no||!st){ $('hE').textContent=no?'상태를 선택해 주십시오.':'CSA 번호를 입력해 주십시오.'; return; }
    if(old){ csEnd($('hE'),{op:'move',via:'in',id:old.id,area:area,slot:slot,st:st,dock:dk(),was:csWas(old),cid:cid+'m'},m,no+'을(를) '+old.area+' '+old.slot+'에서 '+area+' '+slot+'(으)로 옮겼습니다.'); return; }
    csEnd($('hE'),{op:'in',no:no,area:area,slot:slot,st:st,site:$('cfE').value,memo:$('cfM').value,dock:dk(),cid:cid},m,'저장했습니다.'); };
}
function csOpenItem(x){
  if(!x) return; x=csGet(x.id)||x; var row=function(k,v){ return v?'<div class="cs-r"><span>'+k+'</span><b>'+esc(v)+'</b></div>':''; };
  var m=modal('<div class="cs-vh"><h2>'+esc(x.no)+'</h2>'+csChip(x.st)+'</div>'+csRqOf(x.no).map(function(q){ return csRqBox(q,x); }).join('')+row('위치',x.area+' '+x.slot)+row('메모',x.memo)+row('마지막 변경',x.at+' · '+x.who)+'<div class="cs-dz"><div class="h">'+(x.dock?'<span>마지막 '+csDk(x.dock.k)+'</span><small>'+esc(x.dock.loc+' · '+csWhen(x.dock.at)+' · '+x.dock.who)+'</small><button class="u" id="ciU">취소</button>':'<span>상·하차</span><small>표시한 적이 없습니다.</small>')+'</div><div class="cs-dk"><button data-dk="하차">하차</button><button data-dk="상차">상차 (불출)</button></div><div class="err" id="hE" role="alert"></div></div><div class="cs-ac"><button class="btn" id="ciM">이동</button><button class="btn ghost" id="ciS">상태 변경</button><button class="btn ghost" id="ciO">반출</button></div>'+(csArea===x.area?'<button class="cs-del" id="ciD">잘못 등록한 CSA 삭제</button>':'')+'<div id="ciL"></div><div class="acts"><button class="btn ghost" data-close>닫기</button></div>');
  csRqBoxBind(m,x);
  $('ciM').onclick=function(){ m.close(); csTab='map'; csMv=x.id; csArea=null; csQ=''; csDraw(); window.scrollTo(0,0); };
  var dc=newCid(); m.el.querySelectorAll('[data-dk]').forEach(function(b){ b.onclick=function(){ if(b.dataset.dk==='상차'){ m.close(); csFeed(x); return; } csEnd($('hE'),{op:'dock',id:x.id,dock:b.dataset.dk,was:csWas(x),cid:dc+b.dataset.dk},m,x.no+' '+b.dataset.dk+'로 표시했습니다.'); }; });
  if($('ciU')) $('ciU').onclick=function(){ csEnd($('hE'),{op:'undock',id:x.id,cid:dc+'u'},m,x.no+' '+x.dock.k+' 표시를 취소했습니다.'); };
  $('ciS').onclick=function(){ m.close(); csEdit(x); }; $('ciO').onclick=function(){ m.close(); if(csFeedRq(x)) csFeed(x); else csOut(x); }; if($('ciD')) $('ciD').onclick=function(){ m.close(); csDel(x); };   // 삭제는 창고 배치도에서 연 창에만 있음 (작업 요청·검색에서는 잘못 누르기 쉬움)
  if(!/^new_/.test(x.id)) call('getCsaLog',token,{id:x.id}).then(function(r){ var e=m.el.querySelector('#ciL'); if(e&&r.ok&&r.list.length) e.innerHTML='<label class="f">지난 기록</label><div class="cs-lg">'+r.list.slice(0,8).map(function(q){ return csLogRow(q,true); }).join('')+'</div>'; }).catch(function(){});
}
/* ---------- 작업 요청: 메일이나 카톡 글을 붙여 넣으면 CSA 번호와 할 일을 골라내어 CSA 현황 맨 위에 보임. 그 CSA에 하차·상차를 표시하면 자동으로 완료 ---------- */
var csRqB=0;
function csSame(a,b){ return a===b||(csCore(a)===csCore(b)&&(!/^[A-Z]/.test(a)||!/^[A-Z]/.test(b)||a[0]===b[0])); }
function csRq(){ return ((cs&&cs.req)||[]).filter(function(q){ return q.s==='대기'; }); }
function csRqOf(no){ return csRq().filter(function(q){ return csSame(q.no,no); }); }
function csRqItem(no){ return cs.items.filter(function(x){ return x.no===no; })[0]||cs.items.filter(function(x){ return csSame(x.no,no); })[0]; }
function csRqWork(q){ return (q.k?csDk(q.k):'')+'<b>'+esc(q.w||q.k)+'</b>'+(q.to?'<span class="to">'+(q.k==='하차'?esc(q.to)+'에서 회수':'→ '+esc(q.to))+'</span>':q.k==='상차'?'<span class="to no">보낼 곳 미정</span>':''); }
function csRqHtml(){
  var L=csRq(), adm=can('users'), G=[], by={}, fin=(cs.req||[]).filter(function(q){ return q.s==='완료'; }); if(!L.length&&!adm&&!fin.length) return '';
  L.forEach(function(q){ var k=[q.k,q.w,q.from,q.at,q.to].join('|'); if(!by[k]) G.push(by[k]=[]); by[k].push(q); });
  /* 같은 때 온 요청은 하차(회수) 먼저, 그 빈 Cart로 상차 */
  var od=function(q){ return q.k==='하차'?0:q.k==='상차'?1:2; }; G=G.map(function(g,i){ return [g,i]; }).sort(function(a,b){ return a[0][0].at===b[0][0].at&&a[0][0].from===b[0][0].from?od(a[0][0])-od(b[0][0])||a[1]-b[1]:a[1]-b[1]; }).map(function(z){ return z[0]; });
  return '<div class="card cs-rq'+(L.length?' on':'')+'"><div class="h"><h2>작업 요청 '+(L.length?'<em>'+L.length+'건</em>':'<span>없음</span>')+'</h2>'+(adm?'<button class="btn sm ghost" id="rqN">요청 등록</button>':'')+'</div>'+
    G.map(function(g){ var q=g[0]; return '<div class="g"><p>'+csRqWork(q)+'</p><small>'+esc((q.from?q.from+' · ':'')+csWhen(q.at))+'</small><div>'+g.map(function(q){ var x=csRqItem(q.no); return '<button data-rq="'+esc(q.id)+'"><b>'+esc(x?x.no:q.no)+'</b><span>'+(x?esc(x.area+' '+x.slot):'<i>배치도에 없음</i>')+'</span></button>'; }).join('')+'</div></div>'; }).join('')+
    (fin.length?'<details><summary>오늘 완료 '+fin.length+'건</summary>'+fin.map(function(q){ return '<button data-rf="'+esc(q.id)+'"><b>'+esc(q.no)+'</b><span>'+esc((q.k==='상차'?'불출':q.k||q.w)+(q.to?(q.k==='하차'?' · '+q.to+'에서 회수':' → '+q.to):''))+'</span><small>'+esc(q.done.slice(11)+' '+q.who)+'</small></button>'; }).join('')+'</details>':'')+'</div>';
}
function csRqBox(q,x){ return '<div class="cs-rb"><div><p>'+csRqWork(q)+'</p><small>'+esc('작업 요청 · '+(q.from?q.from+' · ':'')+csWhen(q.at))+'</small></div>'+(q.k==='하차'?'<button class="btn sm" data-rp="'+esc(q.id)+'">하차할 자리 고르기</button><button class="u" data-rd="'+esc(q.id)+'">'+(x?'지금 자리에 하차 완료':'자리 없이 완료')+'</button>':'<button class="btn sm" data-rd="'+esc(q.id)+'">'+esc(q.k==='상차'&&x?'불출':q.k?q.k+' 완료':'완료')+'</button>')+(can('users')?'<button class="u" data-rx="'+esc(q.id)+'">요청 삭제</button>':'')+'</div>'; }
function csRqBoxBind(m,x){ var one=function(b,k){ return cs.req.filter(function(q){ return q.id===b.dataset[k]; })[0]; };
  m.el.querySelectorAll('[data-rp]').forEach(function(b){ b.onclick=function(){ var q=one(b,'rp'); m.close(); csTab='map'; csMv=csAsk=null; csArea=null; csQ=csF=''; csPre={no:x?x.no:q.no,to:q.to}; csDraw(); window.scrollTo(0,0); }; });
  m.el.querySelectorAll('[data-rd]').forEach(function(b){ b.onclick=function(){ var q=one(b,'rd'); if(q.k==='상차'&&x){ m.close(); csFeed(x,q); } else if(q.k&&x) csEnd($('hE'),{op:'dock',id:x.id,dock:q.k,was:csWas(x)},m,x.no+' '+q.k+'으로 표시했습니다.'); else { m.close(); csRqSet(q,'done','완료했습니다.'); } }; });
  m.el.querySelectorAll('[data-rx]').forEach(function(b){ b.onclick=function(){ if(b.dataset.y){ m.close(); csRqSet(one(b,'rx'),'del','요청을 삭제했습니다.'); } else { b.dataset.y=1; b.textContent='한 번 더 누르면 삭제'; } }; }); }
function csRqSet(q,op,msg){ var o=[q.s,q.done,q.who]; csSeq++; csRqB++; q.s={done:'완료',open:'대기',del:'삭제'}[op]; q.done=op==='done'?nowAt():''; q.who=D.user.name; if(D) D.csaReq=csRq().length; toast(msg); if(route==='csa') csDraw();
  var bad=function(t){ csRqB--; q.s=o[0]; q.done=o[1]; q.who=o[2]; toast(t); if(route==='csa') csDraw(); }; call('doneCsaReq',token,{id:q.id,op:op}).then(function(r){ if(!r.ok) return bad(r.message); csRqB--; csLoad(false); }).catch(function(){ bad('인터넷 연결을 확인한 뒤 다시 눌러 주십시오.'); }); }
function csRqBind(){ if($('rqN')) $('rqN').onclick=csRqForm; var get=function(id){ return cs.req.filter(function(q){ return q.id===id; })[0]; };
  document.querySelectorAll('#main [data-rq]').forEach(function(b){ b.onclick=function(){ var q=get(b.dataset.rq), x=csRqItem(q.no); if(x) return csOpenItem(x); var m=modal('<h2>'+esc(q.no)+'</h2>'+csRqBox(q)+'<p class="kinfo">'+(q.k==='하차'?'회수해 온 CSA를 내려놓은 자리를 골라 주십시오.':'배치도에 없는 번호입니다. 창고에 들어와 있으면 그 창고의 빈칸을 눌러 등록해 주십시오.')+'</p><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" data-close>닫기</button></div>'); csRqBoxBind(m,null); }; });
  document.querySelectorAll('#main [data-rf]').forEach(function(b){ b.onclick=function(){ var q=get(b.dataset.rf), m=modal('<h2>'+esc(q.no)+' 완료</h2><p class="kinfo">'+esc((q.w||q.k)+' · '+q.done.slice(11)+' '+q.who)+'</p>'+(q.k==='상차'&&!csRqItem(q.no)?'<p class="kinfo">완료를 취소하면 CSA도 있던 자리로 돌아옵니다.</p>':'')+'<div class="acts"><button class="btn ghost" id="rfO">완료 취소</button><button class="btn" data-close>닫기</button></div>'); $('rfO').onclick=function(){ m.close(); csRqSet(q,'open','다시 요청에 넣었습니다.'); }; }; }); }
/* 할 일 알아보기: '상차'·'하차'가 적혀 있으면 그대로, 없으면 불출·넣어 주세요 / 회수·빼 주세요 같은 말로. X = 취소·보류 */
var RQ_U='상차|상역|싣|실어|올려\\s*(?:주|놓)', RQ_D='하차|하역|내려', RQ_U2='불출|출고|출하|반출|투입|공급|나갈|(?:보내|넣어|가져다|갖다)\\s*(?:주|줘|달)|\\bload', RQ_D2='회수|반납|수거|가져\\s*가|가지러|빼\\s*(?:주|줘|달)|\\bunload|pick\\s*up|\\breturn', RQ_X='취소|보류|중지|철회|하지\\s*(?:마|말)|\\bcancel';
function csRqHas(s,w){ return new RegExp(s,'i').test(w); }
function csRqNo(w){ return csRqHas(RQ_X,w)||/(?:상차|하차|불출|회수)\s*(?:작업)?\s*(?:이|가|을|를)?\s*(?:완료|끝)(?:\s*되?었|\s*했|\s*하였|났)/.test(w); }
function csRqKind(w){
  if(csRqNo(w)) return ''; var u=csRqHas(RQ_U,w), d=csRqHas(RQ_D,w); if(u||d) return u===d?'':u?'상차':'하차';
  u=csRqHas(RQ_U2,w)||(/(?:으로|로)\s*(?:이동|이송|옮겨)/.test(w)&&!cs.areas.some(function(a){ return w.replace(/\s/g,'').indexOf(a.n.replace(/\s/g,''))>=0; })); d=csRqHas(RQ_D2,w);
  return u===d?'':u?'상차':'하차';
}
/* 한 줄에 다른 작업이나 다른 공정이 섞여 있으면 CSA 번호에 맞춰 나눔 */
function csRqCut(l){
  var at=function(re,f){ var L=[], x=new RegExp(re,'gi'), m; while((m=x.exec(l))){ var v=f(m); if(v) L.push({i:m.index+(m[0].length-m[0].replace(/^[^A-Za-z0-9가-힣]/,'').length),v:v}); if(!m[0]) x.lastIndex++; } return L; };
  var k0=/(^|[^A-Za-z0-9-])[KC]\d{3,5}/i.test(l), nums=function(){ return at('(?:^|[^A-Za-z0-9-])(?:[KC]\\d{3,5}|\\d{4,5})[A-Z]{0,2}(?![A-Za-z0-9])',function(m){ var v=m[0].replace(/^[^A-Za-z0-9]/,'').toUpperCase(); return /^[KC]/.test(v)||((k0||cs.items.some(function(x){ return csSame(x.no,v); }))&&!/^\s*[년월일시분대개원]/.test(l.slice(m.index+m[0].length)))?v:''; }); };
  var split=function(M){ var N=nums(), kinds={}; M.forEach(function(q){ kinds[q.v]=1; }); if(N.length<2||Object.keys(kinds).length<2) return [l]; var lead=M[0].i<N[0].i&&M[M.length-1].i<N[N.length-1].i, A=lead?M:N, B=lead?N:M, C=[0];
    A.forEach(function(a,n){ if(n&&B.some(function(b){ return b.i>A[n-1].i&&b.i<a.i; })) C.push(a.i); }); return C.map(function(c,n){ return l.slice(c,C[n+1]); }); };
  var acts=function(){ var s=csRqHas(RQ_U,l)&&csRqHas(RQ_D,l); return at(s?RQ_U+'|'+RQ_D+'|'+RQ_X:[RQ_U,RQ_D,RQ_U2,RQ_D2,RQ_X].join('|'),function(m){ return csRqNo(m[0])?'X':csRqHas('^(?:'+RQ_U+'|'+RQ_U2+')',m[0])?'상차':'하차'; }); };
  var k=csRqKind(l), out=[]; split(acts()).forEach(function(s){ l=s; var D=[]; (cs.to||[]).forEach(function(p){ [p.n].concat(p.a||[]).forEach(function(v){ v=v.replace(/\s+/g,''); if(v) D=D.concat(at(v.split('').map(function(c){ return c.replace(/[^A-Za-z0-9가-힣]/,'\\$&'); }).join('\\s*')+'(?![A-Za-z0-9])(?!\\s*에서)',function(){ return p.n; })); }); }); D.sort(function(a,b){ return a.i-b.i; });
    var k1=csRqKind(s)||k; split(D).forEach(function(q,n,a){ out.push(a.length>1&&k1&&!csRqKind(q)?q+' '+k1:q); }); }); return out;
}
/* 메일을 읽기 좋게: 아래 붙은 옛 메일·전화번호·사번은 빼고, 띄어 쓴 번호·물결표로 적은 번호 범위·한 줄에 적은 '하차 후 상차'를 풀어 놓음 */
function csRqTidy(t){
  t=String(t).replace(/\r/g,''); var N=/(?:^|[^A-Za-z0-9])[KC][\s-]?\d{3,5}|(?:^|\D)\d{4,5}\s*호기/i, cut=t.search(/\n[ \t>]*(?:-{2,}\s*(?:original|forwarded|원본|전달)|_{10,}|(?:from|보낸\s*사람|발신인?)\s*[:：])/i);
  if(cut>0&&N.test(t.slice(0,cut))) t=t.slice(0,cut);
  t=t.replace(/[\w.+-]+@[\w.-]+/g,' ').replace(/(?:\+82[-.\s]?|\b0)\d{1,2}[-.)\s]{1,2}\d{3,4}[-.\s]\d{4}\b/g,' ').replace(/(사번|내선|직통|tel|fax|ext|우편번호)\s*[.:：)]?\s*\d[\d-]*/gi,' ')
    .replace(/(^|[^A-Za-z0-9])([KC])[ \t]?[-#]?[ \t]?(?=\d{4,5}(?!\d))/gi,'$1$2')
    .replace(/([KC]?)(\d{4,5})\s*[~∼〜～]\s*([KC]?)(\d{1,5})(?![\d:시일월분])/gi,function(m,k,a,k2,b){ if(b.length===3) return m; var z=b.length<3?a.slice(0,-b.length)+b:b, L=[k+a], i; if(+z<=+a||+z-+a>60) return m; for(i=+a+1;i<+z;i++) if(cs.items.some(function(x){ return x.no.toUpperCase()===(k+i).toUpperCase()||(!k&&csCore(x.no)===String(i)); })) L.push(k+i); return L.concat((k2||k)+z).join(', '); });
  return t.replace(/(^|[^A-Za-z0-9가-힣])셀\s*(\d{1,2})(?!\d)/g,'$1Cell$2').replace(/(^|[^A-Za-z0-9])(\d{1,2})\s*셀/g,'$1Cell$2').split('\n').map(function(l){ return csRqCut(l).join('\n'); }).join('\n');
}
/* 붙여 넣은 글에서 CSA 번호와 할 일 찾기. 번호만 있는 줄은 바로 앞이나 뒤의 글을 할 일로 봄 */
function csRqParse(t){
  t=csRqTidy(t); var R=[], prev='', wait=null, kind=csRqKind, from=(t.match(/안녕하(?:세요|십니까)[,.!\s]*([^\n]{2,30}?)\s*(?:입니다|드립니다)/)||[])[1]||'';
  var tidy=function(w){ return w.replace(/^\s*(?:\d{1,2}\s*[).]|[①-⑳])\s*/,'').replace(/\([\s,]*\)/g,'').replace(/^[\s\-·*]*(?:(?:대상|요청|해당)\s*)?(?:CSA|호기|번호|대상|리스트|목록|No\.?)?\s*(?:CSA|호기|번호|No\.?)?\s*[:：]/i,'').replace(/외\s*\d+\s*대/,'').replace(/(을|를)?\s*(부탁\s*드립니다|부탁드려요|부탁합니다|요청\s*드립니다|요청합니다|바랍니다|해\s*주세요|해\s*주십시오)[.!~\s]*/g,' ').replace(/^[\s,.·:;~\/&+\-]*(?:(?:은|는|을|를|와|과|및|호기|CSA)(?=[\s,]|$)[\s,.·:]*)*/,'').replace(/[\s,.·:;]+$/,'').replace(/\s+/g,' ').trim().slice(0,120); };
  /* 보낼 곳: 'Cell3', '3셀', 'OO공정', 'OO으로 상차'. 번호가 없는 제목 줄에 있으면 그 아래 줄에도 적용 */
  var head='', dest=function(w){ var b=csToFind(w); if(b) return b; var m=w.match(/(?:cell|셀)\s*[#-]?\s*\d{1,2}(?!\d)(?!\s*에서)/i)||w.match(/(?:^|[^\dA-Za-z])(\d{1,2}\s*(?:cell|셀))(?![a-z])(?!\s*에서)/i)||w.match(/([가-힣A-Za-z0-9#-]+ ?(?:공정|라인|현장))(?=\s|으로|로|에(?!서)|까지|$)/)||w.match(/([^\s,()]{2,20}?)(?:으로|로)\s*(?:상차|불출|이동|보내|출하|반출|인계)/); return m?(m[1]||m[0]).replace(/\s+/g,' ').trim().slice(0,40):''; };
  String(t).split(/\r?\n/).forEach(function(l){ var nos=[], nt=[]; l=l.replace(/([KC]?\d{4,5}[A-Z]{0,2})\s*\(([^)]{1,15})\)(?=\s*,|\s*$|\s+[A-Z가-힣])/gi,function(m,n,p){ if(csToFind(p)) return n+' '+p+' '; nt.push(n.toUpperCase()+' '+p.trim()); return n+' '; }); var k0=/(^|[^A-Za-z0-9-])[KC]\d{3,5}/i.test(l), rest=l.replace(/[A-Za-z0-9-]+/g,function(w,i){ var v=w.toUpperCase(), nx=l.slice(i+w.length,i+w.length+1), it=cs.items.some(function(x){ return csSame(x.no,v); }); if(/^[KC]\d{3,5}[A-Z]{0,2}(-\d{1,2})?$/.test(v)||(/^\d{4,5}[A-Z]{0,2}$/.test(v)&&(it||k0)&&!/[년월일시분대개원]/.test(nx))){ var x=csRqItem(v); v=x?x.no:v; if(nos.indexOf(v)<0) nos.push(v); return ' '; } return w; });
    if(!l.trim()) return; if(!nos.length){ if(/^\s*@|안녕/.test(l)) return; var w=tidy(l), to=dest(l); if(to) head=to; if(wait&&w&&!wait.w&&to&&!kind(w)&&w.length<=20){ wait.to=to; prev=''; return; } if(wait&&w){ if(!wait.w){ wait.w=w; wait.k=kind(w); if(to) wait.to=to; w=''; } wait=null; } prev=w; return; }
    var w=tidy(rest.replace(/(\s*,\s*)+/g,', ')); if(w&&nt.length) w=(w+' ('+nt.join(', ')+')').slice(0,120); if(w){ R.push({nos:nos,w:w,k:kind(w),to:dest(rest)||head}); wait=null; prev=''; return; }
    if(wait){ nos.forEach(function(n){ if(wait.nos.indexOf(n)<0) wait.nos.push(n); }); return; } wait={nos:nos,w:kind(prev)?prev:'',k:kind(prev),to:head}; R.push(wait); });
  /* 같은 CSA를 다른 줄에서 '어디로 인계'라고 적었으면 그곳을 보낼 곳으로 */
  R.forEach(function(p){ if(p.k==='상차'&&!p.to) R.forEach(function(o){ if(!p.to&&o.to&&p.nos.every(function(n){ return o.nos.indexOf(n)>=0; })) p.to=o.to; }); });
  /* 번호 줄에는 공정만 있고 할 일은 다른 줄에 한 번만 적은 메일 */
  if(!R.some(function(p){ return p.k; })){ var ks={}; t.split('\n').forEach(function(l){ var k=kind(l); if(k) ks[k]=1; }); ks=Object.keys(ks); if(ks.length===1) R.forEach(function(p){ if(!csRqNo(p.w)&&p.w.length<=16){ p.k=ks[0]; } }); }
  /* 적혀 있지 않으면 메일을 보낸 공정이 상차는 보낼 곳, 하차는 회수할 곳 */
  var pl=csToFind(from,true)||csToFind(t,true); R.forEach(function(p){ if(!p.to&&p.k) p.to=pl; });
  return {from:from,to:pl,list:R};
}
function csRqForm(){
  var cid=newCid(), P=[], pl='', m=modal('<h2>작업 요청 등록</h2><label class="f" for="rqT">메일이나 카톡 내용 붙여 넣기</label><textarea class="inp" id="rqT" rows="6" maxlength="5000" placeholder="메일 내용을 그대로 붙여 넣으십시오."></textarea><div id="rqP"></div><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG" disabled>등록</button></div>',{locked:true});
  /* 확인할 것: 상차인데 배치도에 없는 번호, 공정이 비어 있는 요청 */
  var warn=function(){ P.forEach(function(p,i){ var e=m.el.querySelector('[data-e="'+i+'"]'), miss=p.k==='하차'?[]:p.nos.filter(function(n){ return !csRqItem(n); }), a=[]; if(!e) return;
    if(p.on){ if(miss.length) a.push(miss.join(', ')+' 배치도에 없는 번호입니다. 번호가 맞는지 확인해 주십시오.'); if(p.k&&!(p.to||'').trim()) a.push((p.k==='하차'?'회수할':'보낼')+' 곳이 비어 있습니다. 요청한 공정을 골라 주십시오.'); } e.innerHTML=a.map(esc).join('<br>'); }); };
  var cnt=function(){ warn(); var n=P.reduce(function(s,p){ return s+(p.on?p.nos.length:0); },0); $('hG').disabled=!n; $('hG').textContent=n?n+'대 등록':'등록'; };
  $('hX').onclick=function(){ m.close(); };
  $('rqT').oninput=function(){ var r=csRqParse(this.value); P=r.list; pl=r.to; var any=P.some(function(p){ return p.k; }); P.forEach(function(p){ p.no=csRqNo(p.w); p.on=!p.no&&(!any||!!p.k); }); $('hE').textContent=this.value.trim()&&!P.length?'CSA 번호를 찾지 못했습니다.':'';
    $('rqP').innerHTML=P.length?(cs.to&&cs.to.length?'<label class="f">요청한 공정</label>'+csToBtn(csToNames(),pl,' id="rqA"'):'')+P.map(function(p,i){ return '<div class="rq-f'+(p.on?'':' off')+'"><label class="c"><input type="checkbox" data-o="'+i+'"'+(p.on?' checked':'')+'><b>'+esc(p.nos.join(', '))+'</b></label>'+(p.no?'<em>취소나 완료를 알리는 내용 같아 빼 두었습니다.</em>':p.on?'':'<em>할 일을 알아내지 못해 빼 두었습니다. 필요하면 체크해 주십시오.</em>')+'<small>'+esc(p.nos.map(function(n){ var x=csRqItem(n); return x?n+' '+x.area+' '+x.slot:n+' 배치도에 없음'; }).join(' / '))+'</small><em data-e="'+i+'" aria-live="polite"></em><div class="cs-dk">'+[['상차','상차'],['하차','하차'],['','그 밖의 일']].map(function(k){ return '<button type="button" data-k="'+i+'" data-v="'+k[0]+'" class="'+(k[0]===p.k?'on':'')+'" aria-pressed="'+(k[0]===p.k)+'">'+k[1]+'</button>'; }).join('')+'</div><input class="inp" data-w="'+i+'" maxlength="120" aria-label="할 일" placeholder="할 일" value="'+esc(p.w)+'"><label class="f" for="rqL'+i+'">'+(p.k==='하차'?'회수할 곳':'보낼 곳')+'</label><input class="inp" id="rqL'+i+'" data-l="'+i+'" list="cfSl" maxlength="40" autocomplete="off" placeholder="공정" value="'+esc(p.to||'')+'"></div>'; }).join('')+csSites()+'<label class="f" for="rqF">요청한 사람 (선택)</label><input class="inp" id="rqF" maxlength="40" value="'+esc(r.from)+'">':''; cnt();
    m.el.querySelectorAll('[data-o]').forEach(function(b){ b.onchange=function(){ P[+b.dataset.o].on=b.checked; b.closest('.rq-f').classList.toggle('off',!b.checked); cnt(); }; });
    m.el.querySelectorAll('[data-k]').forEach(function(b){ b.onclick=function(){ P[+b.dataset.k].k=b.dataset.v; m.el.querySelector('[for=rqL'+b.dataset.k+']').textContent=b.dataset.v==='하차'?'회수할 곳':'보낼 곳'; warn(); b.parentNode.querySelectorAll('button').forEach(function(q){ q.classList.toggle('on',q===b); q.setAttribute('aria-pressed',q===b); }); }; });
    m.el.querySelectorAll('[data-w]').forEach(function(b){ b.oninput=function(){ P[+b.dataset.w].w=b.value; }; }); m.el.querySelectorAll('[data-l]').forEach(function(b){ b.oninput=function(){ P[+b.dataset.l].to=b.value.trim(); warn(); }; });
    m.el.querySelectorAll('#rqA button').forEach(function(b){ b.onclick=function(){ var o=pl; pl=pl===b.dataset.v?'':b.dataset.v; m.el.querySelectorAll('#rqA button').forEach(function(q){ q.classList.toggle('on',q.dataset.v===pl); q.setAttribute('aria-pressed',q.dataset.v===pl); }); P.forEach(function(p,i){ if(p.k&&(!p.to||p.to===o)){ p.to=pl; $('rqL'+i).value=pl; } }); warn(); }; }); };
  $('hG').onclick=function(){ var L=[]; P.forEach(function(p){ if(p.on) p.nos.forEach(function(n){ L.push({no:n,k:p.k,w:p.w,to:p.to||''}); }); }); hzSend(this,$('hE'),'addCsaReq',{list:L,from:($('rqF')||{}).value||'',cid:cid},function(r){ m.close(); toast(r.n+'대를 요청에 올렸습니다.'); csLoad(true); }); };
}
/* ---------- 쉽게 옮기기 ---------- */
/* 빈칸(c,r) 아래로 붙어 있는 CSA를 한 칸씩 위로, 위로 붙어 있는 CSA를 한 칸씩 아래로 */
function csPull(slot,dir){ var a=cs.areas.filter(function(y){ return y.n===csArea; })[0], c=slot[0], L=[], r=+slot.slice(1)+dir, ds=csDoors(a), by={}; cs.items.forEach(function(y){ if(y.area===csArea) by[y.slot]=y; }); for(;r>=1&&r<=a.rows&&by[c+r]&&!csDoorAt(ds,c.charCodeAt(0)-65,r);r+=dir) L.push({x:by[c+r],slot:c+(r-dir)}); return L; }
function csEzBar(){
  var x=csMv&&csGet(csMv), k=csAsk, B=function(id,t,c){ return '<button class="btn'+(c||'')+'" id="'+id+'">'+t+'</button>'; }, t, b;
  if(k&&k.k==='swap'){ t='<b>'+esc(csGet(k.a).no)+'</b> ↔ <b>'+esc(csGet(k.b).no)+'</b> 바꿀까요?'; b=B('ezN','아니요',' ghost')+B('ezY','자리 바꾸기'); }
  else if(k&&k.k==='gap'){ var u=csPull(k.slot,1), d=csPull(k.slot,-1); t='<b>'+k.slot+'</b> 빈칸입니다'; b=B('ezW','새 CSA 등록')+(u.length?B('ezU','아래 '+u.length+'대를 위로',' ghost'):'')+(d.length?B('ezD','위 '+d.length+'대를 아래로',' ghost'):'')+B('ezN','취소',' ghost'); }
  else if(csPre){ t='<b>'+esc(csPre.no)+'</b> '+(csArea?'어디에 하차하셨습니까?':'어느 창고에 하차하셨습니까?'); b=(csArea?B('ezA','다른 창고',' ghost'):'')+B('ezN','취소',' ghost'); }
  else if(x){ t='<b>'+esc(x.no)+'</b> '+(csArea?'어디에 놓으셨습니까?':'어느 창고에 놓으셨습니까?'); b=(csArea?B('ezC','상차 (불출)',csFeedRq(x)?'':' ghost')+B('ezA','다른 창고',' ghost')+B('ezO','하차·상태·기타',' ghost'):'')+B('ezN','취소',' ghost'); }
  else { t='옮길 CSA를 누르십시오'; b='<input id="csFq" class="inp" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="번호 찾기" aria-label="CSA 번호 찾기" value="'+esc(csF)+'">'+(csUd?B('ezB','<small>'+esc(csUd.t)+'</small>되돌리기',' ghost u'):''); }
  return '<div class="cs-ez'+(x||k||csPre?' on':'')+'"><p>'+t+'</p><div>'+b+'</div>'+(x||k||csPre?'':'<div id="csFr" aria-live="polite"></div>')+'</div>';
}
function csEzBind(M){
  var on=function(i,f){ if($(i)) $(i).onclick=f; }, no=function(){ csAsk=null; csMv=null; csPre=null; csDraw(); };
  on('ezN',no); on('ezB',function(){ if(csUd) csUd.f(); }); on('ezA',function(){ csArea=null; csDraw(); window.scrollTo(0,0); }); on('ezC',function(){ var x=csGet(csMv); csMv=null; csDraw(); csFeed(x); });
  if($('csFq')){ $('csFq').oninput=function(){ csF=this.value; csFind(true); }; $('csFq').onkeydown=function(e){ if(e.key!=='Enter') return; var r=csFind(), x=r.here.length===1?r.here[0]:!r.here.length&&r.off.length===1?r.off[0]:null; if(!x) return; if(r.here.length){ csMv=x.id; csF=''; } else csArea=x.area; csDraw(); }; csFind(); }
  on('ezO',function(){ var x=csGet(csMv); csMv=null; csDraw(); csOpenItem(x); });
  on('ezY',function(){ var a=csGet(csAsk.a), b=csGet(csAsk.b); csMulti([{x:a,area:b.area,slot:b.slot},{x:b,area:a.area,slot:a.slot}],'자리 바꾸기',a.no+' ↔ '+b.no); });
  var pull=function(dir){ var L=csPull(csAsk.slot,dir); csMulti(L.map(function(q){ return {x:q.x,area:csArea,slot:q.slot}; }),'줄 당기기',L.length+'대 당김'); };
  on('ezU',function(){ pull(1); }); on('ezD',function(){ pull(-1); }); on('ezW',function(){ var s=csAsk.slot; no(); csIn(csArea,s); });
  if(csTab!=='map'||!csArea) return;
  if(csPre){ M.querySelectorAll('[data-ci]').forEach(function(b){ b.onclick=function(){ toast('빈칸을 눌러 주십시오.'); }; }); M.querySelectorAll('[data-ce]').forEach(function(b){ b.onclick=function(){ csIn(csArea,b.dataset.ce,{no:csPre.no,st:'',dock:'하차',site:csPre.to||'',msg:''}); }; }); return; }
  M.querySelectorAll('[data-ci]').forEach(function(b){ var id=b.dataset.ci; if(csAsk&&(csAsk.a===id||csAsk.b===id)) b.classList.add('ez'); b.onclick=function(){ csF=''; if(csAsk){ csAsk=null; csMv=null; } if(!csMv) csMv=id; else if(csMv===id) csMv=null; else csAsk={k:'swap',area:csArea,a:csMv,b:id}; csDraw(); }; });
  M.querySelectorAll('[data-ce]').forEach(function(b){ var s=b.dataset.ce; if(csAsk&&csAsk.slot===s) b.classList.add('ez'); b.onclick=function(){
    if(csAsk){ csAsk=null; csMv=null; } var x=csMv&&csGet(csMv);
    if(x){ csMulti([{x:x,area:csArea,slot:s}],'',x.no+' → '+s); return; }
    if(csPull(s,1).length||csPull(s,-1).length){ csAsk={k:'gap',area:csArea,slot:s}; csDraw(); } else csIn(csArea,s); }; });
}
/* 창고 안 번호 찾기: 맞는 것만 진하게, 다른 창고에 있으면 그리로 가는 버튼 */
function csFind(go){
  var M=$('csM'), e=$('csFr'), q=csNoFix(csF), on=q.length>1, hit=on?cs.items.filter(function(x){ return x.no.indexOf(q)>=0; }):[], here=hit.filter(function(x){ return x.area===csArea; }), off=hit.filter(function(x){ return x.area!==csArea; }), r={here:here,off:off}; if(!M||!e) return r;
  M.classList.toggle('fd',on&&here.length>0); M.querySelectorAll('[data-ci]').forEach(function(b){ b.classList.toggle('hit',here.some(function(x){ return x.id===b.dataset.ci; })); });
  var out=on&&!hit.length?(csOuts||[]).filter(function(x){ return x.no.indexOf(q)>=0; })[0]:null; if(on&&!hit.length) csOutLoad();
  e.innerHTML=!on?'':(here.length?'<p>'+(here.length>3?'이 창고에 '+here.length+'대 있습니다. 번호를 더 적어 주십시오.':here.map(function(x){ return '<b>'+esc(x.no)+'</b> '+esc(x.slot); }).join(', ')+'에 있습니다.')+'</p>':'')+(off.length?(here.length?'':'<p>이 창고에는 없습니다.</p>')+off.slice(0,4).map(function(x){ return '<button type="button" data-fg="'+esc(x.area)+'"><b>'+esc(x.no)+'</b><span>'+esc(x.area+' '+x.slot)+'</span><em>보기</em></button>'; }).join(''):'')+(hit.length?'':'<p>'+(out?'<b>'+esc(out.no)+'</b> '+esc(csWhen(out.at)+' '+(out.site?out.site+'(으)로 ':'')+'반출했습니다.'):'배치도에 없는 번호입니다.')+'</p>');
  e.querySelectorAll('[data-fg]').forEach(function(b){ b.onclick=function(){ csArea=b.dataset.fg; csDraw(); }; });
  if((go||on)&&here.length&&here.length<4){ var b=M.querySelector('.hit'); if(b) b.scrollIntoView({block:'nearest',inline:'nearest'}); } return r;
}
/* 여러 대를 한 번에 옮기고 되돌리기를 보여 줌. L=[{x,area,slot}] */
function csMulti(L,k,text,back){
  var old=L.map(function(q){ return {id:q.x.id,no:q.x.no,area:q.x.area,slot:q.x.slot}; }), to=L.map(function(q){ return q.area+'|'+q.slot; });
  csAsk=null; csMv=null; csEnd({},L.length===1?{op:'move',id:L[0].x.id,area:L[0].area,slot:L[0].slot,was:csWas(L[0].x)}:{op:'multi',k:k,id:L[0].x.id,moves:L.map(function(q){ return {id:q.x.id,area:q.area,slot:q.slot,was:csWas(q.x)}; })},{close:function(){}},back?text:'');
  csUd=back?null:{t:text,f:function(){ var N=old.map(function(o,i){ var y=cs&&cs.items&&cs.items.filter(function(z){ return z.no===o.no; })[0]; return y&&y.area+'|'+y.slot===to[i]?{x:y,area:o.area,slot:o.slot}:null; }); csUd=null;
    if(N.indexOf(null)>=0||cs.items.some(function(z){ return !N.some(function(n){ return n.x===z; })&&N.some(function(n){ return n.area===z.area&&n.slot===z.slot; }); })){ csDraw(); toast('그사이 자리가 바뀌어 되돌리지 못했습니다.'); } else csMulti(N,'되돌리기','원래대로 되돌렸습니다.',true); }}; if(route==='csa') csDraw();
}
function csEdit(x){
  var st=x.st, cid=newCid(), m=modal('<h2>'+esc(x.no)+' 상태 변경</h2>'+csStBtn(st)+'<label class="f" for="cfM">메모 (선택)</label><input class="inp" id="cfM" maxlength="200" value="'+esc(x.memo)+'"><details class="cs-d"><summary>번호를 잘못 적었을 때</summary>'+csNoHtml()+'</details><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG">저장</button></div>',{locked:true,nofocus:true});
  var num=csNoBind(x.no,x.id); csStBind(function(v){ st=v; }); $('hX').onclick=function(){ m.close(); };
  $('hG').onclick=function(){ var no=num(), d={op:'edit',id:x.id,st:st,memo:$('cfM').value,was:csWas(x),cid:cid}; if(!no){ $('hE').textContent='CSA 번호를 입력해 주십시오.'; return; } if(no!==x.no) d.no=no; csEnd($('hE'),d,m,'저장했습니다.'); };
}
/* 글에서 정해 둔 보낼 곳 찾기. 여러 곳이면 마지막. '해체 후 OO으로'처럼 거쳐 가는 곳과 'OO에서'는 뺌 */
function csToFind(w,any){
  var at=-1, r=''; (cs.to||[]).forEach(function(p){ [p.n].concat(p.a||[]).forEach(function(v){ v=v.replace(/\s+/g,''); if(!v) return;
    var x=new RegExp('(^|[^A-Za-z0-9])('+v.split('').map(function(c){ return c.replace(/[^A-Za-z0-9가-힣]/,'\\$&'); }).join('\\s*')+')(?![A-Za-z0-9])(?!\\s*(?:작업|공정)?\\s*(?:후'+(any?'':'|에서')+'))','gi'), m; while((m=x.exec(w))){ if(m.index>at){ at=m.index; r=p.n; } } }); }); return r;
}
function csToBtn(L,v,at){ return '<div class="cs-tp"'+(at||'')+'>'+L.map(function(n){ return '<button type="button" data-v="'+esc(n)+'" class="'+(n===v?'on':'')+'" aria-pressed="'+(n===v)+'">'+esc(n)+'</button>'; }).join('')+'</div>'; }
function csToNames(){ return (cs.to||[]).map(function(p){ return p.n; }); }
/* 상차 = 불출: 창고에서 빠지고 반출 기록에 보낸 곳과 함께 남음 */
function csFeedRq(x){ return csRqOf(x.no).filter(function(q){ return q.k==='상차'; })[0]; }
function csFeed(x,q){
  q=q||csFeedRq(x)||{}; var T=csToNames(), L=(T.length?T.concat(q.to):[q.to].concat((cs.req||[]).map(function(r){ return r.to; }),cs.sites||[]).slice(0,6)).filter(function(v,i,a){ return v&&a.indexOf(v)===i; }), cid=newCid();
  var m=modal('<h2>'+esc(x.no)+' 불출</h2><div class="cs-go fd"><span>'+esc(x.area)+'<b>'+esc(x.slot)+'</b></span><em>→</em><span>보낼 곳<b id="cfT"></b></span></div>'+(L.length?csToBtn(L,q.to,' id="cfP"'):'')+'<label class="f" for="cfE">'+(L.length?'목록에 없으면 적어 주십시오':'보낼 곳')+'</label><input class="inp" id="cfE" maxlength="40" autocomplete="off"><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG">불출</button></div>',{locked:true,nofocus:true});
  var v=q.to||'', draw=function(){ $('cfT').textContent=v||'?'; m.el.querySelectorAll('#cfP button').forEach(function(b){ b.classList.toggle('on',b.dataset.v===v); b.setAttribute('aria-pressed',b.dataset.v===v); }); }; draw();
  m.el.querySelectorAll('#cfP button').forEach(function(b){ b.onclick=function(){ v=b.dataset.v; $('cfE').value=''; $('hE').textContent=''; draw(); }; }); $('cfE').oninput=function(){ v=this.value.trim(); $('hE').textContent=''; draw(); };
  $('hX').onclick=function(){ m.close(); }; $('hG').onclick=function(){ if(!v){ $('hE').textContent='보낼 곳을 선택하거나 적어 주십시오.'; return; } csEnd($('hE'),{op:'out',dock:'상차',id:x.id,site:v,memo:'불출',was:csWas(x),cid:cid},m,x.no+' → '+v+' 불출했습니다.'); };
}
function csOut(x){
  var cid=newCid(), m=modal('<h2>'+esc(x.no)+' 반출</h2><p class="kinfo">배치도에서 빠지고, <b>반출 기록</b>에서 언제든 찾아볼 수 있습니다.</p><label class="f" for="cfE">보내는 Site (선택)</label><input class="inp" id="cfE" list="cfSl" maxlength="40" autocomplete="off">'+csSites()+'<label class="f" for="cfM">메모 (선택)</label><input class="inp" id="cfM" maxlength="200" placeholder="폐기 등">'+'<div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG">반출</button></div>',{locked:true,nofocus:true});
  $('hX').onclick=function(){ m.close(); }; $('hG').onclick=function(){ csEnd($('hE'),{op:'out',id:x.id,site:$('cfE').value,memo:$('cfM').value,was:csWas(x),cid:cid},m,x.no+'을(를) 반출했습니다.'); };
}
/* 잘못 적은 것을 지움. 반출로 세지 않고, 누가 지웠는지는 변경 기록에 남음 */
function csDel(x){
  var cid=newCid(), m=modal('<h2>'+esc(x.no)+' 삭제</h2><p class="kinfo" style="font-size:16px;line-height:1.6">잘못 등록한 것을 지울 때만 사용합니다.<br>실제로 나간 CSA는 <b>반출</b>을 눌러 주십시오.</p><div class="cs-r"><span>위치</span><b>'+esc(x.area+' '+x.slot)+'</b></div><div class="cs-r"><span>상태</span><b>'+esc(x.st||'상태 없음')+'</b></div><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG" style="background:#C02A15">삭제</button></div>',{locked:true,nofocus:true});
  $('hX').onclick=function(){ m.close(); }; $('hG').onclick=function(){ csEnd($('hE'),{op:'del',id:x.id,was:csWas(x),cid:cid},m,x.no+'을(를) 삭제했습니다.'); };
}
/* 끌어서 옮기기: 휴대폰은 꾹 누른 다음, 컴퓨터는 마우스로 바로. 놓으면 저장하고 잠깐 되돌리기를 보여 줌 */
var csDg=null, csDgR=false;
function csDragBind(M){
  if(csMv||csPre) return; var p0=null, tm=0;
  var cell=function(x,y){ var e=document.elementFromPoint(x,y); return e&&M.contains(e)?e.closest('button'):null; };
  var start=function(b,x,y,touch){ var it=csGet(b.dataset.ci); if(!it) return; var r=b.getBoundingClientRect(), g=document.createElement('div'), s=Math.max(1,54/r.width); g.className='cs-gh'; g.innerHTML='<em></em><b>'+esc(it.no)+'</b>'; g.style.cssText=csSty(it.st); document.body.appendChild(g);
    csDg={x:it,b:b,g:g,touch:touch,at:null,px:x,py:y,out:false}; b.classList.add('dg'); M.classList.add('dgo'); if(touch&&navigator.vibrate) try{ navigator.vibrate(30); }catch(e){} move(x,y); csDg.t=setInterval(edge,16); };
  var move=function(x,y){ var d=csDg; d.px=x; d.py=y; d.g.style.left=x+'px'; d.g.style.top=(y-(d.touch?34:10))+'px'; var c=cell(x,y), k=c&&c.dataset.ce?c:null; if(c!==d.b) d.out=true; if(d.at!==k){ if(d.at) d.at.classList.remove('to'); if(k) k.classList.add('to'); d.at=k; } d.g.classList.toggle('no',!k&&c!==d.b); d.g.firstChild.textContent=k?k.dataset.ce:c===d.b?d.x.slot:'빈칸에 놓기'; };
  var edge=function(){ var d=csDg; if(!d) return; var r=M.getBoundingClientRect(), t=Math.max(r.top,csFull?0:70), b=Math.min(r.bottom,window.innerHeight-(csFull?0:70)), v=function(p,a,z){ return p<a+34?-Math.min(11,(a+34-p)/3):p>z-34?Math.min(11,(p-z+34)/3):0; }, dx=v(d.px,r.left,r.right), dy=v(d.py,t,b), o=M.scrollTop, l=M.scrollLeft; if(!dx&&!dy) return; if(!d.out) return;
    M.scrollLeft+=dx; M.scrollTop+=dy; if(dy&&M.scrollTop===o&&!csFull) window.scrollBy(0,dy); if(M.scrollLeft!==l||dy) move(d.px,d.py); };   // 가장자리로 가져가면 저절로 밀림
  var end=function(ok){ var d=csDg; clearTimeout(tm); p0=null; if(!d) return; clearInterval(d.t); d.g.remove(); d.b.classList.remove('dg'); M.classList.remove('dgo'); if(d.at) d.at.classList.remove('to'); csDg=null;
    var x=csGet(d.x.id), k=d.at&&d.at.dataset.ce; if(ok&&x&&k) csMulti([{x:x,area:x.area,slot:k}],'',x.no+' → '+k); else if(ok&&d.touch&&!d.out&&x) csOpenItem(x); else if(ok&&d.out&&cell(d.px,d.py)!==d.b) toast('빈칸에 놓아 주십시오.'); if(csDgR){ csDgR=false; if(route==='csa') csDraw(); } };
  csDragEnd=end;
  M.addEventListener('touchstart',function(e){ clearTimeout(tm); if(csDg){ end(false); return; } p0=null; var b=e.target.closest('[data-ci]'); if(e.touches.length!==1||!b||M.classList.contains('tiny')) return; var t=e.touches[0]; p0=[t.clientX,t.clientY]; tm=setTimeout(function(){ if(p0&&b.isConnected) start(b,p0[0],p0[1],true); },380); },{passive:true});
  M.addEventListener('touchmove',function(e){ var t=e.touches[0]; if(csDg){ e.preventDefault(); move(t.clientX,t.clientY); return; } if(p0&&Math.hypot(t.clientX-p0[0],t.clientY-p0[1])>9){ clearTimeout(tm); p0=null; } },{passive:false});
  M.addEventListener('touchend',function(e){ if(csDg&&e.cancelable) e.preventDefault(); end(true); },{passive:false});
  M.addEventListener('touchcancel',function(){ end(false); });
  M.addEventListener('contextmenu',function(e){ if(p0||csDg) e.preventDefault(); });
  M.addEventListener('mousedown',function(e){ var b=e.target.closest('[data-ci]'); if(e.button||!b) return; var x0=e.clientX, y0=e.clientY;
    var mv=function(q){ if(csDg) move(q.clientX,q.clientY); else if(Math.hypot(q.clientX-x0,q.clientY-y0)>6&&b.isConnected) start(b,q.clientX,q.clientY,false); }, off=function(){ window.removeEventListener('mousemove',mv); window.removeEventListener('mouseup',up); window.removeEventListener('keydown',esc_,true); }, up=function(){ off(); if(!csDg) return; var stop=function(q){ q.stopPropagation(); q.preventDefault(); }; window.addEventListener('click',stop,true); setTimeout(function(){ window.removeEventListener('click',stop,true); },0); end(true); }, esc_=function(q){ if(q.key==='Escape'&&csDg){ q.stopPropagation(); off(); end(false); } };
    window.addEventListener('mousemove',mv); window.addEventListener('mouseup',up); window.addEventListener('keydown',esc_,true); });
}
var csDragEnd=function(){};
window.addEventListener('blur',function(){ if(csDg) csDragEnd(false); });
/* 구역 추가·설정 (관리자) */
function csAreaForm(a){
  var xl=a?a.xl!==false:true, m=modal('<h2>'+(a?esc(a.n)+' 설정':'구역 추가')+'</h2>'+(a?'':'<label class="f" for="caN">구역 이름</label><input class="inp" id="caN" maxlength="30" autocomplete="off">')+'<div class="cs-rc"><div><label class="f" for="caR">줄 수 <span class="muted" style="font-weight:500">세로, 60까지</span></label><input class="inp" id="caR" type="number" inputmode="numeric" min="1" max="60" value="'+(a?a.rows:5)+'"></div><div><label class="f" for="caC">칸 수 <span class="muted" style="font-weight:500">가로, 26까지</span></label><input class="inp" id="caC" type="number" inputmode="numeric" min="2" max="26" value="'+(a?a.cols:6)+'"></div></div><label class="f" for="caO">문·시설 표시 <span class="muted" style="font-weight:500">선택</span></label><textarea class="inp" id="caO" rows="3" maxlength="400" autocomplete="off" autocapitalize="characters" placeholder="예: A4:D4=게시판, 우1:우2=셔터문">'+esc(a&&a.door||'')+'</textarea><p class="muted" style="margin-top:6px;font-size:14px;line-height:1.55">칸=이름을 쉼표로 나누어 적습니다. 배치도 바깥은 위A, 아래A, 좌5, 우5처럼 적습니다.</p><label class="f">내려받는 엑셀에</label><div class="cs-st" id="caX"><button type="button" data-v="1">넣기</button><button type="button" data-v="">안 넣기</button></div><p class="muted" style="margin-top:8px;font-size:14.5px">내려받을 때마다 다시 고를 수 있습니다.</p><div class="err" id="hE" role="alert"></div><div class="acts">'+(a?'<button class="btn ghost" id="caD">구역 삭제</button>':'<button class="btn ghost" id="hX">닫기</button>')+'<button class="btn" id="hG">'+(a?'저장':'추가')+'</button></div>'+(a?'<button class="btn ghost full" id="hX" style="margin-top:8px">닫기</button>':''),{locked:true,nofocus:!!a});
  var draw=function(){ $('caX').querySelectorAll('button').forEach(function(b){ var on=!!b.dataset.v===xl; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }); }; draw(); $('caX').querySelectorAll('button').forEach(function(b){ b.onclick=function(){ xl=!!b.dataset.v; draw(); }; });
  $('hX').onclick=function(){ m.close(); };
  $('hG').onclick=function(){ var n=a?a.n:$('caN').value.trim(); if(!n){ $('hE').textContent='구역 이름을 입력해 주십시오.'; return; } hzSend(this,$('hE'),'saveCsaArea',{op:a?'edit':'add',n:n,rows:$('caR').value,cols:$('caC').value,door:$('caO').value,xl:xl},function(){ m.close(); toast(a?'저장했습니다.':n+' 구역을 추가했습니다.'); csLoad(true); }); };
  if($('caD')) $('caD').onclick=function(){ if(!this.dataset.go){ this.dataset.go=1; this.textContent='한 번 더 누르면 삭제'; return; } hzSend(this,$('hE'),'saveCsaArea',{op:'del',n:a.n},function(){ m.close(); csArea=null; toast('구역을 삭제했습니다.'); csLoad(true); }); };
}
/* 앱에서 추가한 구역이 있으면 내려받기 전에 넣을 구역을 고름 */
function csPick(own,done){
  var on={}; own.forEach(function(a){ on[a.n]=a.xl!==false; });
  var m=modal('<h2>엑셀에 넣을 구역</h2><p class="kinfo">끄면 그 구역의 CSA는 엑셀과 합계에서 빠집니다. 기타 재고는 항상 들어갑니다.</p><div class="cs-pk">'+own.map(function(a){ return '<label><input type="checkbox" data-pk="'+esc(a.n)+'"'+(on[a.n]?' checked':'')+'><span>'+esc(a.n)+'</span><small>'+cs.items.filter(function(x){ return x.area===a.n; }).length+'대</small></label>'; }).join('')+'</div><div class="acts"><button class="btn ghost" data-close>취소</button><button class="btn" id="cpG">내려받기</button></div>',{nofocus:true});
  $('cpG').onclick=function(){ var L=[].slice.call(m.el.querySelectorAll('[data-pk]')).filter(function(c){ return c.checked; }).map(function(c){ return c.dataset.pk; }); if(!L.length){ toast('구역을 하나 이상 선택해 주십시오.'); return; } m.close(); done(L); };
}
/* ---------- 변경 기록 ---------- */
function csLogRow(q,one){ var mv=q.from!==q.to; return '<div><time>'+esc(one?q.at.slice(5).replace('-','/'):q.at.slice(11))+'</time><div><b>'+(one?'':esc(q.no)+' ')+esc(q.kind)+(q.dock&&q.dock!==q.kind&&q.kind!=='반출 취소'?' · '+esc(q.dock):'')+'</b><span>'+[!mv&&q.dock?esc(q.to):mv?(q.from&&q.to?esc(q.from)+' → '+esc(q.to):esc(q.to||q.from)):'',q.st0!==q.st1&&q.st1?(q.st0?esc(q.st0)+' → ':'')+esc(q.st1):'',q.site?(q.kind==='반출'?'보낸 곳 ':'Site ')+esc(q.site):'',esc(q.memo)].filter(Boolean).join('<br>')+'</span></div><small>'+esc(q.who)+'</small></div>'; }
function csLogHtml(){ return '<div class="fk-mh"><button class="btn sm ghost" data-cd="-1" aria-label="이전 날">‹</button><b>'+esc(csDay.slice(5).replace('-','월 '))+'일</b><button class="btn sm ghost" data-cd="1" aria-label="다음 날"'+(csDay>=cs.day?' disabled':'')+'>›</button>'+(can('users')?'<button class="btn sm" id="csX">이 날 엑셀</button>':'')+'</div><div class="card">'+(!csLog?'<div class="empty">불러오는 중…</div>':csLog.length?'<div class="cs-lg">'+csLog.map(function(q){ return csLogRow(q); }).join('')+'</div>':'<div class="empty">바뀐 내용이 없습니다.</div>')+'</div>'; }
function csLogLoad(){ var d=csDay; call('getCsaLog',token,{day:d}).then(function(r){ if(d!==csDay||route!=='csa'||csTab!=='log') return; if(!r.ok){ toast(r.message); return; } csLog=r.list; if(cs) csDraw(); }).catch(function(){ toast('인터넷 연결을 확인해 주십시오.'); }); }
function csLogBind(){ document.querySelectorAll('[data-cd]').forEach(function(b){ b.onclick=function(){ csDay=new Date(Date.parse(csDay+'T00:00:00Z')+864e5*+b.dataset.cd).toISOString().slice(0,10); csLog=null; csDraw(); csLogLoad(); }; }); if($('csX')) $('csX').onclick=function(){ csDown(csDay,this); }; }
/* ---------- 신규 CSA (관리자): 앱에 처음 등록된 번호. 새로 생산된 CSA를 알아보려는 목록. 돌아온 CSA는 넣지 않음 ---------- */
var csNews=null, csNs='';
function csNewLoad(){ call('getCsaLog',token,{fresh:true}).then(function(r){ if(!D||route!=='csa') return; if(!r.ok){ toast(r.message); return; } var same=csNews&&JSON.stringify(csNews)===JSON.stringify(r.list); csNews=r.list; if(!same&&cs&&csTab==='new') csDraw(); }).catch(function(){ if(csTab==='new') toast('인터넷 연결을 확인해 주십시오.'); }); }
function csNewHtml(){
  if(!csNews) return '<div class="card empty">불러오는 중…</div>'; if(!csNews.length) return '<div class="card empty">새로 등록된 CSA가 없습니다.</div>';
  var n={}, G=[]; csNews.forEach(function(x){ n[x.st]=(n[x.st]||0)+1; }); if(csNs&&!n[csNs]) csNs='';
  csNews.forEach(function(x){ if(csNs&&x.st!==csNs) return; var d=x.at.slice(0,10), g=G[G.length-1]; if(!g||g[0]!==d) G.push(g=[d,[]]); g[1].push(x); });
  return '<div class="filters"><button data-ns="" class="'+(csNs?'':'on')+'">전체 '+csNews.length+'</button>'+Object.keys(n).sort(function(a,b){ return n[b]-n[a]; }).map(function(s){ return '<button data-ns="'+esc(s)+'" class="'+(csNs===s?'on':'')+'">'+esc(s)+' '+n[s]+'</button>'; }).join('')+'</div>'+
    G.map(function(g){ return '<div class="card cs-ou"><h2>'+(g[0].slice(0,4)===cs.day.slice(0,4)?'':g[0].slice(0,4)+'년 ')+ +g[0].slice(5,7)+'월 '+ +g[0].slice(8)+'일 <span class="muted">'+g[1].length+'대</span></h2>'+g[1].sort(function(a,b){ return cmpKo(b.no,a.no); }).map(function(x){ var w=csGet(x.id); return '<button data-nw="'+esc(x.id)+'"><b>'+esc(x.no)+'</b><span>'+csChip(x.st)+'<br>'+(w?esc(w.area+' '+w.slot):x.now?esc(x.now):esc(x.out)+'(으)로 나감')+'</span><small>'+esc(x.at.slice(11))+'<br>'+esc(x.who)+'</small></button>'; }).join('')+'</div>'; }).join('')+
    '<p class="kinfo">앱에 처음 등록된 번호만 모았습니다. 나갔다가 돌아온 CSA와 잘못 등록해 지운 CSA는 빠집니다.</p>';
}
function csNewBind(){
  document.querySelectorAll('[data-ns]').forEach(function(b){ b.onclick=function(){ csNs=b.dataset.ns; csDraw(); }; });
  document.querySelectorAll('[data-nw]').forEach(function(b){ b.onclick=function(){ var w=csGet(b.dataset.nw), x=csNews.filter(function(y){ return y.id===b.dataset.nw; })[0]; if(w) csOpenItem(w); else if(x&&x.out) toast(x.no+' '+csWhen(x.oat)+' '+x.out+'(으)로 나갔습니다.'); }; });
}
/* ---------- 반출 기록: 배치도에서 빠진 CSA가 언제, 어디서, 어디로, 누가 내보냈는지 ---------- */
var csOuts=null, csOq='', csOt=0;
function csOutLoad(){ if(Date.now()-csOt<8000&&csOuts) return; csOt=Date.now(); call('getCsaLog',token,{out:true}).then(function(r){ if(!D||route!=='csa') return; if(!r.ok){ csOt=0; return; } var same=csOuts&&JSON.stringify(csOuts)===JSON.stringify(r.list); csOuts=r.list; if(same||!cs) return; if(csTab==='out'&&$('coL')){ $('coL').innerHTML=csOutList(); csOutOpen(); } else if($('csL')&&csNoFix(csQ)){ $('csL').innerHTML=csListHtml(); csListBind(); } else if($('csFq')) csFind(); }).catch(function(){ csOt=0; if(csTab==='out'&&!csOuts) toast('인터넷 연결을 확인해 주십시오.'); }); }
function csOutRow(q,day){ return '<button data-co="'+esc(q.id)+'"><b>'+esc(q.no)+'</b><span>'+esc(q.from)+(q.kind==='엑셀'?'에서 빠짐 (엑셀)':' → '+esc(q.site||'보낸 곳 적지 않음'))+(q.memo&&q.kind!=='엑셀'?'<br>'+esc(q.memo):'')+'</span><small>'+esc(day?+q.at.slice(5,7)+'월 '+ +q.at.slice(8,10)+'일':q.at.slice(11))+'<br>'+esc(q.who)+'</small></button>'; }
function csOutList(){
  if(!csOuts) return '<div class="card empty">불러오는 중…</div>'; var q=csNoFix(csOq), s=csOq.trim(), L=csOuts.filter(function(x){ return !s||(q&&x.no.indexOf(q)>=0)||(x.site+' '+x.memo).indexOf(s)>=0; }), G=[];
  if(!L.length) return '<div class="card empty">'+(s?'해당하는 반출 기록이 없습니다.':'반출한 CSA가 없습니다.')+'</div>';
  L.forEach(function(x){ var d=x.at.slice(0,10), g=G[G.length-1]; if(!g||g[0]!==d) G.push(g=[d,[]]); g[1].push(x); });
  return G.map(function(g){ return '<div class="card cs-ou"><h2>'+(g[0].slice(0,4)===cs.day.slice(0,4)?'':g[0].slice(0,4)+'년 ')+ +g[0].slice(5,7)+'월 '+ +g[0].slice(8)+'일 <span class="muted">'+g[1].length+'대</span></h2>'+g[1].map(function(x){ return csOutRow(x); }).join('')+'</div>'; }).join('');
}
function csOutHtml(){ return '<div class="org-tools"><input id="coQ" type="search" placeholder="CSA 번호나 보낸 곳 검색" autocomplete="off" value="'+esc(csOq)+'"></div><div id="coL">'+csOutList()+'</div>'; }
function csOutBind(){ $('coQ').oninput=function(){ csOq=this.value; $('coL').innerHTML=csOutList(); csOutOpen(); }; csOutOpen(); }
function csOutOpen(){ document.querySelectorAll('#main [data-co]').forEach(function(b){ b.onclick=function(){
  var q=(csOuts||[]).filter(function(x){ return x.id===b.dataset.co; })[0]; if(!q) return; var row=function(k,v){ return v?'<div class="cs-r"><span>'+k+'</span><b>'+esc(v)+'</b></div>':''; }, now=cs.items.filter(function(x){ return x.no===q.no; })[0];
  var m=modal('<div class="cs-vh"><h2>'+esc(q.no)+'</h2>'+csChip(q.st0)+'</div>'+row(q.kind==='엑셀'?'빠진 시각':'반출 시각',q.at)+row('있던 자리',q.from)+row('보낸 곳',q.site||(q.kind==='엑셀'?'':'적지 않음'))+row('메모',q.memo)+row('처리한 사람',q.kind==='엑셀'?'엑셀 올리기':q.who)+row('지금',now?now.area+' '+now.slot+'에 다시 들어와 있음':'')+'<div id="coH"></div><div class="err" id="hE" role="alert"></div><div class="acts">'+(q.kind==='반출'&&q.cid&&!now?'<button class="btn ghost" id="coB">창고로 되돌리기</button>':'')+'<button class="btn ghost" data-close>닫기</button></div>',{nofocus:true});
  if($('coB')) $('coB').onclick=function(){ var b=this; if(!b.dataset.y){ b.dataset.y=1; b.textContent='한 번 더 누르면 되돌림'; return; } hzSend(b,$('hE'),'saveCsa',{op:'back',id:q.cid},function(r){ m.close(); csOuts=null; csOt=0; toast(q.no+'을(를) '+r.loc+'(으)로 되돌렸습니다.'); csDraw(); csOutLoad(); csLoad(true); }); };
  if(q.cid) call('getCsaLog',token,{id:q.cid}).then(function(r){ var h=m.el.querySelector('#coH'); if(h&&r.ok&&r.list.length>1) h.innerHTML='<label class="f">지난 기록</label><div class="cs-lg">'+r.list.slice(0,8).map(function(z){ return csLogRow(z,true); }).join('')+'</div>'; }).catch(function(){});
}; }); }
/* ---------- 엑셀: 배치도와 목록이 있는 시트를 찾아 읽음 ---------- */
function csOpen(buf){
  var Z; try{ Z=zipOpen(buf); }catch(e){ return Promise.reject(e); }
  return Promise.all(['xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/sharedStrings.xml','xl/styles.xml','xl/theme/theme1.xml'].map(Z.xml)).then(function(r){
    if(!r[0]||!r[1]) throw new Error(KU_BAD); var rel={}, ss=kfTags(r[2],'si').map(kfText), W={Z:Z,wb:r[0],sty:r[3],theme:r[4]};
    kfTags(r[1],'Relationship').forEach(function(x){ rel[x.getAttribute('Id')]=kfPath('xl/workbook.xml',x.getAttribute('Target')); });
    return Promise.all(kfTags(r[0],'sheet').map(function(x){ var p=rel[x.getAttributeNS(KF_R,'id')||x.getAttribute('r:id')]; return Z.xml(p).then(function(d){ if(!d) return null; var C={}, R={}; kfTags(d,'row').forEach(function(q){ R[q.getAttribute('r')]=q; }); kfTags(d,'c').forEach(function(c){ C[c.getAttribute('r')]=c; });
      var val=function(a){ var c=C[a]; if(!c) return ''; var t=c.getAttribute('t'), v=kfTags(c,'v')[0]; return (t==='inlineStr'?kfText(c):!v?'':t==='s'?ss[+v.textContent]||'':v.textContent).trim(); }, SH={}, fx=function(a){ var f=C[a]&&kfTags(C[a],'f')[0]; if(!f) return ''; if(f.textContent) return f.textContent; var m=SH[f.getAttribute('si')]; return m?csShift(m[1],m[0],a):''; };
      Object.keys(C).forEach(function(a){ var f=kfTags(C[a],'f')[0]; if(f&&f.getAttribute('t')==='shared'&&f.textContent) SH[f.getAttribute('si')]=[a,f.textContent]; });
      return csScan({n:x.getAttribute('name'),path:p,doc:d,C:C,R:R,val:val,fx:fx}); }); })).then(function(L){ W.T={}; L.forEach(function(q){ if(q) W.T[q.n]=q; }); if(csMeta(W)) return W; W.S=L.filter(function(s){ return s&&s.areas.length&&s.st.length; })[0]; if(!W.S) throw new Error('엑셀에서 CSA 배치도를 찾지 못했습니다. 배치도(A~F 칸)와 상태별 수량, CSA 목록이 있는 파일을 선택해 주십시오.'); return W; }); });
}
/* 묶어서 저장된 수식(공유 수식)을 그 칸의 수식으로 풀기 */
function csShift(f,from,to){
  var n=function(c){ return c.split('').reduce(function(t,q){ return t*26+q.charCodeAt(0)-64; },0); }, L=function(v){ var t=''; while(v>0){ t=String.fromCharCode(65+(v-1)%26)+t; v=Math.floor((v-1)/26); } return t; }, p=from.match(/([A-Z]+)(\d+)/), q=to.match(/([A-Z]+)(\d+)/), dc=n(q[1])-n(p[1]), dr=q[2]-p[2];
  return f.split('"').map(function(t,i){ return i%2?t:t.replace(/(\$?)\b([A-Z]{1,3})(\$?)(\d+)\b/g,function(m,a,c,b,r){ return a+(a?c:L(n(c)+dc))+b+(b?r:+r+dr); }); }).join('"');
}
function csScan(S){
  var last=Math.max.apply(null,Object.keys(S.R).map(Number).concat(0)), r, i, L=function(n){ return String.fromCharCode(n); }; S.areas=[]; S.st=[]; S.list={};
  for(r=2;r<=last;r++){ if(S.val('I'+r)!=='A'||S.val('J'+r)!=='B') continue; var n=2; while(n<26&&S.val(csX(n)+r)===L(65+n)) n++; var a={n:S.val('I'+(r-1)),top:r,rows:0,cols:n}; while(/^\d+$/.test(S.val('H'+(r+a.rows+1)))&&+S.val('H'+(r+a.rows+1))===a.rows+1) a.rows++; if(a.n&&a.rows) S.areas.push(a); }
  for(r=1;r<=30;r++) if(S.val('C'+r)&&/COUNTIF/i.test(S.fx('D'+r))) S.st.push({n:S.val('C'+r),a:'C'+r});
  for(r=1;r<=last;r++){ var m=S.fx('D'+r).replace(/\$/g,'').match(/^IF\(([A-Z]+\d+)=""/i); if(m) S.list[m[1]]=r; }
  return S;
}
/* 배치도 칸 번호(0=A) → 엑셀 열. F(N열) 다음은 간격용으로 좁은 O열을 비우고 P열부터 이어짐 */
function csColL(n){ var t=''; while(n>0){ t=String.fromCharCode(65+(n-1)%26)+t; n=Math.floor((n-1)/26); } return t; }
function csX(i){ return csColL(i<6?9+i:10+i); }
function csCell(a,slot){ return csX(slot.charCodeAt(0)-65)+(a.top+ +slot.slice(1)); }
/* 상태 이름 칸의 바탕색 */
function csFill(W,addr){
  try{ var x=kfTags(kfTags(W.sty,'cellXfs')[0],'xf')[+W.S.C[addr].getAttribute('s')], g=kfTags(kfTags(kfTags(W.sty,'fills')[0],'fill')[+x.getAttribute('fillId')],'fgColor')[0]; if(g.getAttribute('rgb')) return '#'+g.getAttribute('rgb').slice(-6);
    var t=+g.getAttribute('theme'), T=['lt1','dk1','lt2','dk2','accent1','accent2','accent3','accent4','accent5','accent6'][t], c=kfTags(kfTags(W.theme,T)[0],'*').filter(function(q){ return /Clr$/.test(q.localName); })[0], h=c.getAttribute('lastClr')||c.getAttribute('val'), k=+g.getAttribute('tint')||0;
    return '#'+[0,2,4].map(function(i){ var v=parseInt(h.substr(i,2),16); v=Math.round(k<0?v*(1+k):v+(255-v)*k); return ('0'+v.toString(16)).slice(-2); }).join('').toUpperCase(); }catch(e){ return ''; }
}
function csRead(W){
  var S=W.S, items=[]; S.areas.forEach(function(a){ for(var r=1;r<=a.rows;r++) for(var c=0;c<a.cols;c++){ var k=String.fromCharCode(65+c)+r, q=csCell(a,k), no=csNoFix(S.val(q)); if(no&&no!=='출입문') items.push({no:no,area:a.n,slot:k,st:S.list[q]?S.val('E'+S.list[q]):''}); } });
  return {areas:S.areas.map(function(a){ return {n:a.n,rows:a.rows,cols:a.cols}; }),st:S.st.map(function(s){ return {n:s.n,c:csFill(W,s.a)}; }),items:items};
}
/* ---------- 기타 재고: CSA가 아닌 재고 표. 표 구성은 시트 [기타재고]에 있고 앱에서는 숫자만 고침 ---------- */
function csStk(L){
  var T=[], by={}; (L||[]).forEach(function(x){ var t=by[x.t]; if(!t){ t=by[x.t]={t:x.t,rows:[],cols:[],sum:'',v:{}}; T.push(t); } if(t.rows.indexOf(x.r)<0) t.rows.push(x.r); if(t.cols.indexOf(x.c)<0) t.cols.push(x.c); if(x.sum) t.sum=x.sum; if(x.own) t.own=true; t.v[x.r+'|'+x.c]=x; if(x.at&&x.at>(t.at||'')){ t.at=x.at; t.who=x.who; } }); return T;
}
/* 직원이 고치는 표를 맨 위에 보임 (앱에서만. 엑셀은 시트 순서 그대로) */
function csStkHtml(){
  var adm=can('users'); return csStk(cs.stock).map(function(t,i){ return [t,i]; }).sort(function(a,b){ return (b[0].own?1:0)-(a[0].own?1:0)||a[1]-b[1]; }).map(function(q){ var t=q[0], i=q[1], ed=adm||t.own, tg=ed?'button':'div', one=t.rows.length===1&&!t.rows[0], add=function(R,C){ return R.reduce(function(s,r){ return C.reduce(function(q,c){ return q+(+(t.v[r+'|'+c]||{}).v||0); },s); },0); };
    return '<'+tg+' class="card cs-sk"'+(ed?' data-sk="'+i+'"':'')+'><span class="h"><b>'+esc(t.t)+'</b>'+(ed?'<em>숫자 고치기</em>':'')+'</span><table><tr>'+(one?'':'<th></th>')+t.cols.map(function(c){ return '<th>'+esc(c)+'</th>'; }).join('')+(t.sum?'<th>'+esc(t.sum)+'</th>':'')+'</tr>'+t.rows.map(function(r){ return '<tr>'+(one?'':'<th>'+esc(r)+'</th>')+t.cols.map(function(c){ var x=t.v[r+'|'+c]; return '<td>'+(x&&x.v!==''?esc(x.v):'–')+'</td>'; }).join('')+(t.sum?'<td class="s">'+add([r],t.cols)+'</td>':'')+'</tr>'; }).join('')+(t.sum&&!one?'<tr><th>합계</th>'+t.cols.map(function(c){ return '<td class="s">'+add(t.rows,[c])+'</td>'; }).join('')+'<td class="s">'+add(t.rows,t.cols)+'</td></tr>':'')+'</table>'+(t.at?'<small>'+esc(t.at.slice(5,16).replace('-','/')+' '+t.who)+'</small>':'')+'</'+tg+'>'; }).join('');
}
function csStkForm(t){
  var K=[], m=modal('<h2>'+esc(t.t)+'</h2>'+t.rows.map(function(r){ return (r?'<label class="f">'+esc(r)+'</label>':'')+'<div class="cs-si">'+t.cols.map(function(c){ var x=t.v[r+'|'+c]; if(!x) return ''; K.push(x); return '<label><span>'+esc(c)+'</span><input class="inp" inputmode="numeric" maxlength="7" data-si="'+(K.length-1)+'" value="'+esc(x.v)+'"></label>'; }).join('')+'</div>'; }).join('')+(t.sum?'<p class="muted" style="margin-top:10px;font-size:14.5px">합계는 자동으로 계산됩니다.</p>':'')+'<div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">취소</button><button class="btn" id="hG">저장</button></div>',{locked:true,nofocus:true});
  m.el.querySelectorAll('[data-si]').forEach(function(i){ i.onfocus=function(){ i.select(); }; }); $('hX').onclick=function(){ m.close(); };
  $('hG').onclick=function(){ var L=[]; m.el.querySelectorAll('[data-si]').forEach(function(i){ var x=K[+i.dataset.si], v=i.value.replace(/[,\s]/g,''); if(v!==x.v) L.push({t:x.t,r:x.r,c:x.c,v:v,was:x.v}); }); if(!L.length){ m.close(); return; } hzSend(this,$('hE'),'saveCsaStock',{list:L},function(){ m.close(); toast('저장했습니다.'); csLoad(true); }); };
}
/* ---------- 일일재고 엑셀 만들기 ----------
   한 시트에 모두 넣음. 배치도 칸에 번호만 적으면 목록, 색, 위치, 수량이 수식으로 따라 바뀜. 새 CSA만 상태를 고름. 다시 올릴 때 쓰는 자리 정보는 숨긴 열(CSH부터)에 있음 */
var CSN='일일재고', CSH=101, CSCH='원래 있던 CSA 상태 바꾸기';
function csBook(){
  var fonts=[], fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'], bds=['<border><left/><right/><top/><bottom/><diagonal/></border>'], xfs=[], keys={}, idx=function(L,x){ var i=L.indexOf(x); return i<0?L.push(x)-1:i; }, B={sheets:[],dxf:[]};
  B.s=function(o){ var k=JSON.stringify(o); if(k in keys) return keys[k];
    var f=idx(fonts,'<font>'+(o.b?'<b/>':'')+'<sz val="'+(o.z||10)+'"/><color rgb="FF'+(o.c||'1B1F28')+'"/><name val="맑은 고딕"/><family val="2"/></font>'), g=o.g?idx(fills,'<fill><patternFill patternType="solid"><fgColor rgb="FF'+o.g+'"/><bgColor indexed="64"/></patternFill></fill>'):0, e=function(n){ return '<'+n+' style="thin"><color rgb="FFBFC4CE"/></'+n+'>'; }, d=o.n?0:idx(bds,'<border>'+e('left')+e('right')+e('top')+e('bottom')+'<diagonal/></border>');
    return keys[k]=xfs.push('<xf numFmtId="'+(o.f==='대'?164:o.f==='x'?165:o.f==='@'?49:o.f===0?1:0)+'" fontId="'+f+'" fillId="'+g+'" borderId="'+d+'" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="'+(o.a||'center')+'" vertical="center"'+(o.w?' wrapText="1"':'')+'/></xf>')-1; };
  B.s({n:1});
  B.sheet=function(n,o){ var S={n:n,C:{},H:{},mg:[],cf:'',dv:'',o:o||{}}; B.sheets.push(S);
    S.set=function(c,r,v,s,f){ (S.C[r]=S.C[r]||{})[c]=[v,B.s(s),f]; }; S.box=function(c1,r1,c2,r2,v,s,f){ for(var r=r1;r<=r2;r++) for(var c=c1;c<=c2;c++) S.set(c,r,r===r1&&c===c1?v:'',s,r===r1&&c===c1?f:''); if(c2>c1||r2>r1) S.mg.push(csColL(c1)+r1+':'+csColL(c2)+r2); }; return S; };
  B.blob=function(names){
    var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS='http://schemas.openxmlformats.org/', R=NS+'officeDocument/2006/relationships', P=NS+'package/2006/', M=NS+'spreadsheetml/2006/main', MT='application/vnd.openxmlformats-officedocument.spreadsheetml.', x=function(v){ return esc(String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')); };
    var files=B.sheets.map(function(S,i){ var o=S.o, body=Object.keys(S.C).map(Number).concat(Object.keys(S.H).map(Number)).filter(function(r,j,L){ return L.indexOf(r)===j; }).sort(function(a,b){ return a-b; }).map(function(r){ var C=S.C[r]||{}; return '<row r="'+r+'"'+(S.H[r]?' ht="'+S.H[r]+'" customHeight="1"':'')+'>'+Object.keys(C).map(Number).sort(function(a,b){ return a-b; }).map(function(c){ var q=C[c], v=q[0], num=typeof v==='number', e=v===''||v==null; return '<c r="'+csColL(c)+r+'" s="'+q[1]+'"'+(q[2]?(num?'':' t="str"')+'><f>'+x(q[2])+'</f><v>'+x(v)+'</v></c>':e?'/>':num?'><v>'+v+'</v></c>':' t="inlineStr"><is><t xml:space="preserve">'+x(v)+'</t></is></c>'); }).join('')+'</row>'; }).join('');
      return ['xl/worksheets/sheet'+(i+1)+'.xml',X+'<worksheet xmlns="'+M+'"><sheetPr>'+(o.tab?'<tabColor rgb="FF'+o.tab+'"/>':'')+'<pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"'+(o.zoom?' zoomScale="'+o.zoom+'" zoomScaleNormal="'+o.zoom+'"':'')+(i?'':' tabSelected="1"')+'>'+(o.fz?'<pane ySplit="'+o.fz+'" topLeftCell="A'+(o.fz+1)+'" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="'+(o.rh||18)+'" customHeight="1"/><cols>'+o.cols.map(function(w,j){ return '<col min="'+(w[1]||j+1)+'" max="'+(w[2]||j+1)+'" width="'+w[0]+'" customWidth="1"'+(w[3]?' hidden="1"':'')+'/>'; }).join('')+'</cols><sheetData>'+body+'</sheetData>'+(o.af?'<autoFilter ref="'+o.af+'"/>':'')+(S.mg.length?'<mergeCells count="'+S.mg.length+'">'+S.mg.map(function(q){ return '<mergeCell ref="'+q+'"/>'; }).join('')+'</mergeCells>':'')+S.cf+S.dv+'<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="'+(o.a3?8:9)+'" orientation="'+(o.land?'landscape':'portrait')+'" fitToWidth="1" fitToHeight="'+(o.one?1:0)+'"/>'+(o.brk&&o.brk.length?'<rowBreaks count="'+o.brk.length+'" manualBreakCount="'+o.brk.length+'">'+o.brk.map(function(q){ return '<brk id="'+q+'" max="16383" man="1"/>'; }).join('')+'</rowBreaks>':'')+(o.txt?'<ignoredErrors><ignoredError sqref="'+o.txt+'" numberStoredAsText="1"/></ignoredErrors>':'')+'</worksheet>']; });
    var sty=X+'<styleSheet xmlns="'+M+'"><numFmts count="2"><numFmt numFmtId="164" formatCode="0&quot;대&quot;"/><numFmt numFmtId="165" formatCode=";;;"/></numFmts><fonts count="'+fonts.length+'">'+fonts.join('')+'</fonts><fills count="'+fills.length+'">'+fills.join('')+'</fills><borders count="'+bds.length+'">'+bds.join('')+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="표준" xfId="0" builtinId="0"/></cellStyles><dxfs count="'+B.dxf.length+'">'+B.dxf.join('')+'</dxfs></styleSheet>', n=B.sheets.length;
    return new Blob([zipStore([['[Content_Types].xml',X+'<Types xmlns="'+P+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+MT+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+MT+'styles+xml"/>'+files.map(function(f){ return '<Override PartName="/'+f[0]+'" ContentType="'+MT+'worksheet+xml"/>'; }).join('')+'</Types>'],
      ['_rels/.rels',X+'<Relationships xmlns="'+P+'relationships"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml',X+'<workbook xmlns="'+M+'" xmlns:r="'+R+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+B.sheets.map(function(S,i){ return '<sheet name="'+x(S.n)+'" sheetId="'+(i+1)+'"'+(S.o.hide?' state="hidden"':'')+' r:id="rId'+(i+1)+'"/>'; }).join('')+'</sheets><definedNames>'+names.sort(function(a,b){ return a[0]<b[0]?-1:1; }).map(function(q){ return '<definedName name="'+q[0]+'"'+(q[2]!=null?' localSheetId="'+q[2]+'"'+(q[3]?' hidden="1"':''):'')+'>'+x(q[1])+'</definedName>'; }).join('')+'</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels',X+'<Relationships xmlns="'+P+'relationships">'+files.map(function(f,i){ return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="'+f[0].slice(3)+'"/>'; }).join('')+'<Relationship Id="rId'+(n+1)+'" Type="'+R+'/styles" Target="styles.xml"/></Relationships>'],['xl/styles.xml',sty]].concat(files))],{type:MT+'sheet'});
  };
  return B;
}
function csXlsx(d,inc){
  var B=csBook(), areas=cs.areas.filter(function(a){ return inc.indexOf(a.n)>=0; }), at={}, ord={}, q=function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }, ink='1B1F28', A=csColL;
  areas.forEach(function(a,i){ ord[a.n]=i; }); var items=d.items.filter(function(x){ return x.area in ord; }), skip=d.items.length-items.length;
  items.sort(function(a,b){ return ord[a.area]-ord[b.area]||+a.slot.slice(1)-+b.slot.slice(1)||(a.slot<b.slot?-1:1); }); items.forEach(function(x){ at[x.area+'|'+x.slot]=x; });
  /* 왼쪽 B~F: 상태별 수량, 상태 바꾸기 표, 자동으로 정렬되는 목록 / 가운데 I부터: 위치별 수량과 배치도 (I 왼쪽 시설, J 줄 번호, K부터 A칸) / 오른쪽 R부터: 기타 재고, 입고·반출 / 숨긴 CSH열부터: 자리 정보와 계산용 */
  var most=Math.max.apply(null,areas.map(function(a){ return a.cols; }).concat(6)), R=13+most, X=CSH, E0=X+9+most, hide=E0+9+cs.st.length, F=[], N=B.sheet(CSN,{txt:'A1:'+A(hide)+'600',one:1,a3:1,fz:3,tab:ink,rh:18,zoom:85,cols:[[2],[6],[14],[22],[20],[22],[1],[2.5],[10],[5],[9.7,11,11+most],[2.5,12+most,12+most],[8.6,R,R+11],[3,R+12,X-1],[3,X,hide,1]]});
  var HD={b:1,c:'FFFFFF',g:ink}, SB={b:1,g:'E9EBEF'}, TX={}, SUM={b:1,g:'F4F5F7',f:0}, IN={g:'FFF8DC',f:0}, NT={n:1,a:'left',c:'5B6270',z:9}, LB={b:1,g:'E3E6EB',c:'4A5160',w:1,z:9}, HX={n:1}, H2={n:1,b:1,z:12,a:'left'}, day=d.day.slice(0,4)+'년 '+ +d.day.slice(5,7)+'월 '+ +d.day.slice(8)+'일', meta={v:6,day:d.day,inc:inc,stock:[],lab:[],sz:{}}; meta.e=E0; areas.forEach(function(a){ meta.sz[a.n]=a.rows; });
  B.dxf=cs.st.map(function(s){ var c=csCol(s.n).slice(1); return '<dxf><font><color rgb="FF'+csInk('#'+c).replace('#fff','#FFFFFF').slice(1)+'"/></font><fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor rgb="FF'+c+'"/></patternFill></fill></dxf>'; }); var bad=B.dxf.push('<dxf><font><b/><color rgb="FFFFFFFF"/></font><fill><patternFill patternType="solid"><fgColor rgb="FFC02A15"/><bgColor rgb="FFC02A15"/></patternFill></fill></dxf>')-1, pr=1;
  /* 목록의 상태 칸: 칸 안의 글자와 상관없이 그 줄 번호의 지금 상태가 보이게 하는 서식 */
  var fm=function(k,t){ var z='&quot;'+esc(String(t).replace(/["\\]/g,''))+'&quot;'; return B.dxf.push(B.dxf[k].replace('<fill>','<numFmt numFmtId="'+(171+B.dxf.length)+'" formatCode="'+[z,z,z,z].join(';')+'"/><fill>'))-1; }, lf=cs.st.map(function(s,i){ return fm(i,s.n); }), l0=fm(bad,'상태 고르기'), l2=fm(bad,'번호 겹침'), hx=B.dxf.push('<dxf><numFmt numFmtId="170" formatCode=";;;"/></dxf>')-1;
  var cf=function(sq,L){ return '<conditionalFormatting sqref="'+sq+'">'+L.map(function(r){ return '<cfRule type="expression" dxfId="'+r[0]+'" priority="'+(pr++)+'"><formula>'+esc(r[1])+'</formula></cfRule>'; }).join('')+'</conditionalFormatting>'; };
  var g=[], G={}; cs.st.forEach(function(s){ var k=s.grp||'CSA 상태별'; if(!G[k]){ G[k]=[]; g.push(k); } G[k].push(s); });
  var n0=4+g.reduce(function(t,k){ return t+G[k].length+4; },0)+2, r0=n0, nF=areas.reduce(function(t,a){ var ds=csDoors(a), n=0; for(var y=1;y<=a.rows;y++) for(var c=0;c<a.cols;c++) if(!csDoorAt(ds,c,y)) n++; return t+n; },0)+1, nK=0, rk, fg=function(i){ var c=A(X+3+i); return '$'+c+'$2:$'+c+'$'+nF; }, cnt=function(k,v){ return items.filter(function(x){ return x[k]===v; }).length; }, sums=[], r=4, c, y; rk=r0+nF-2; var L6=cs.st.length, KR='$'+A(E0+6)+'$'+r0+':$'+A(E0+6)+'$'+rk, AR=' → ';
  N.H[1]=30; N.set(2,1,'일일 재고 현황',{n:1,b:1,z:18,a:'left'}); N.set(6,1,day,{n:1,b:1,z:12,a:'left'}); N.set(2,2,'배치도에 번호를 적으면 CSA 목록에 저절로 나옵니다. 목록에서 상태를 고릅니다.',NT);
  /* 상태별 수량 */
  g.forEach(function(k){ N.set(2,r,k,H2); r++; N.box(2,r,3,r,'상태',HD); N.set(4,r,'수량',HD); N.box(5,r,6,r,'비고',HD); var a=++r; G[k].forEach(function(s){ var h=csCol(s.n).slice(1); N.box(2,r,3,r,s.n,{b:1,g:h,c:csInk('#'+h)==='#fff'?'FFFFFF':ink}); N.set(4,r,cnt('st',s.n),{f:0},'COUNTIF('+fg(3)+',B'+r+')'); N.box(5,r,6,r,s.note||'',{z:9,c:'C02A15'}); r++; }); N.box(2,r,3,r,'소계',SUM); N.set(4,r,G[k].reduce(function(t,s){ return t+cnt('st',s.n); },0),SUM,'SUM(D'+a+':D'+(r-1)+')'); N.box(5,r,6,r,'',SUM); sums.push('D'+r); r+=2; });
  var nb=B.dxf.push('<dxf><fill><patternFill patternType="solid"><fgColor rgb="FFF4F5F7"/><bgColor rgb="FFF4F5F7"/></patternFill></fill><border><left style="thin"><color rgb="FFBFC4CE"/></left><right style="thin"><color rgb="FFBFC4CE"/></right><top style="thin"><color rgb="FFBFC4CE"/></top><bottom style="thin"><color rgb="FFBFC4CE"/></bottom></border></dxf>')-1, x, hc=function(c,r){ return '$'+A(c)+'$'+r; }, hr=function(c){ return '$'+A(c)+'$2:$'+A(c)+'$'+nF; }, hb=function(c){ return '$'+A(c)+'$2:$'+A(c)+'$'+Math.max(2,d.items.length+1); };
  /* CSA 목록: 배치도에 적힌 순서(창고, 줄, 칸)대로 자동으로 나옴. 상태는 목록에서 바로 고름
     · 고르는 값은 '번호 → 상태'라서, 새 번호가 끼어 줄이 밀려도 상태는 번호를 따라감
     · 밀려서 다른 번호의 선택이 들어 있는 칸에서 고르면, 그 선택도 뒤에 붙여 함께 남김(번호 → 상태 / 번호 → 상태) */
  N.set(2,r0-2,'CSA 목록',H2); N.set(4,r0-2,'배치도 순서대로 저절로 나옵니다. 상태 칸을 눌러 고릅니다.',NT); ['No','CSA 번호','상태 ▼','메모','위치'].forEach(function(h,i){ N.set(i+2,r0-1,h,HD); });
  for(r=r0;r<=rk;r++){ x=items[r-r0]||{}; var k0=r-r0+1, m0='MATCH('+k0+','+hr(E0)+',0)', get=function(rng){ return 'IFERROR(INDEX('+rng+','+m0+'),"")'; };
    N.set(2,r,x.no?k0:'',{n:1,c:'5B6270'},'IF($C'+r+'="","",'+k0+')'); N.set(3,r,x.no||'',{n:1,b:1},get(fg(0))); N.set(4,r,x.no?x.st||'상태 고르기':'',{n:1},'IF($C'+r+'="","",IFERROR(INDEX('+hb(E0+2)+',MATCH($C'+r+','+hb(E0+1)+',0))&"","상태 고르기"))'); N.set(6,r,x.area||'',{n:1,c:'5B6270'},get(fg(1)));
    N.set(5,r,x.memo||'',{n:1,a:'left'},'IF($C'+r+'="","",IFERROR(INDEX('+hb(E0+3)+',MATCH($C'+r+','+hb(E0+1)+',0))&"",""))');
    var K='$'+A(E0+6)+r, P='FIND("/ "&$C'+r+'&"'+AR+'",'+K+')', Z='$'+A(E0+8+L6)+r;
    N.set(E0+6,r,'',HX,'IF(ISNUMBER(FIND("'+AR+'",$D'+r+')),"/ "&$D'+r+'&" /","")'); N.set(E0+7,r,x.no?x.st||'상태 없음':'',HX,get(fg(3)));
    N.set(E0+8+L6,r,'',HX,'IF(OR($C'+r+'="",'+K+'=""),"",IFERROR(LEFT('+K+','+P+'-1)&MID('+K+',FIND(" /",'+K+','+P+'+2)+1,999),'+K+'))');   // 이 칸에 들어 있는 다른 번호의 선택
    cs.st.forEach(function(s,i){ N.set(E0+8+i,r,x.no?x.no+AR+s.n:'',HX,'IF($C'+r+'="","",$C'+r+'&"'+AR+'"&$'+A(X+1)+'$'+(i+2)+'&IF(LEN('+Z+')>1," "&LEFT('+Z+',LEN('+Z+')-2),""))'); }); }
  /* 앱이 아는 번호와 상태 (엑셀에 넣지 않는 창고 포함) */
  d.items.forEach(function(z,i){ N.set(E0+1,i+2,z.no,HX); N.set(E0+2,i+2,z.st||'',HX); N.set(E0+3,i+2,z.memo||'',HX); });
  var sQ='$'+A(E0+7)+r0; N.cf=cf('D'+r0+':D'+rk,[[hx,'$C'+r0+'=""'],[l0,sQ+'="상태 없음"'],[l2,sQ+'="겹침"']].concat(cs.st.map(function(s,i){ return [lf[i],sQ+'='+q(s.n)]; })))+cf('C'+r0+':C'+rk,[[bad,'AND($C'+r0+'<>"",OR('+sQ+'="상태 없음",'+sQ+'="겹침"))']])+cf('B'+r0+':F'+rk,[[nb,'$C'+r0+'<>""']]);
  N.dv='<dataValidations count="2"><dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="상태" error="적지 말고 칸 오른쪽의 화살표를 눌러 상태를 골라 주십시오." sqref="D'+r0+':D'+rk+'"><formula1>$'+A(E0+8)+r0+':$'+A(E0+7+L6)+r0+'</formula1></dataValidation><dataValidation type="custom" showErrorMessage="1" errorTitle="자동 목록" error="번호와 위치는 자동으로 나옵니다. 번호는 배치도에서 고치고, 여기서는 상태만 골라 주십시오." sqref="B'+r0+':C'+rk+' E'+r0+':F'+rk+'"><formula1>FALSE</formula1></dataValidation></dataValidations>';
  cs.st.forEach(function(s,i){ N.set(X+1,i+2,s.n,HX); });
  /* 맨 위에 늘 보이는 안내: 겹친 번호 → 상태를 골라야 하는 번호 → 없으면 빈칸. 누르면 그 줄로 이동 */
  var NO='상태 없음', DUP='겹침', pick=function(k){ return 'INDEX('+fg(0)+',MATCH('+q(k)+','+fg(3)+',0))'; };
  N.box(9,1,16,1,'',{n:1,b:1,z:13,a:'left',c:'C02A15'},'IF(COUNTIF('+fg(3)+','+q(DUP)+')>0,"번호 겹침: "&'+pick(DUP)+'&" 이(가) 배치도에 두 번 있습니다.",IF(COUNTIF('+fg(3)+','+q(NO)+')>0,HYPERLINK("#D"&(INDEX('+hr(E0)+',MATCH('+q(NO)+','+fg(3)+',0))+'+(r0-1)+'),"▶ "&'+pick(NO)+'&" 상태 고르기 (여기를 누르십시오)"),""))');
  /* 배치도 */
  var sq=[], fr=2, mR=11+most, BG={n:1,g:'F4F5F7'}, yy; r=5;
  N.set(9,4,'배치도',H2); N.box(9,2,12,2,'배치도로 이동',{n:1,z:9,a:'left',c:'5B6270'},'HYPERLINK("#K6","▲ 배치도로 이동")'); N.C[2][9][0]='▲ 배치도로 이동';
  areas.forEach(function(a){
    var ds=csDoors(a), T=ds.some(function(z){ return z.r1<1; })?1:0, D=ds.some(function(z){ return z.r1>a.rows; })?1:0, top=r+1+T, w=10+a.cols, f='K'+(top+1), l=A(w)+(top+a.rows), ab='$K$'+(top+1)+':$'+A(w)+'$'+(top+a.rows);
    N.box(9,r,mR-1,r,a.n,{b:1,c:'FFFFFF',g:ink,z:11}); N.set(mR,r,cnt('area',a.n),{b:1,c:'FFFFFF',g:ink,z:11,f:'대'},'COUNTIFS('+fg(1)+','+q(a.n)+','+fg(0)+',"?*")');
    for(yy=r+1;yy<=top+a.rows+D;yy++) for(c=9;c<=mR;c++) N.set(c,yy,'',BG);
    N.set(10,r+1,'',SB); for(c=0;c<a.cols;c++) N.set(11+c,r+1,String.fromCharCode(65+c),SB);
    for(y=1;y<=a.rows;y++){ N.set(10,top+y,y,SB); for(c=0;c<a.cols;c++){ if(csDoorAt(ds,c,y)) continue; var s=String.fromCharCode(65+c)+y, u=at[a.n+'|'+s], N0='$'+A(X+3)+'$'+fr; N.set(11+c,top+y,u?u.no:'',{b:1,f:'@'}); N.set(X+3,fr,u?u.no:'',HX,'UPPER(SUBSTITUTE(INDEX('+ab+','+y+','+(c+1)+')&""," ",""))'); N.set(X+4,fr,a.n,HX); N.set(X+5,fr,s,HX); N.set(X+6,fr,u?u.st||NO:'',HX,'IF('+N0+'="","",IF(COUNTIF('+fg(0)+','+N0+')>1,'+q(DUP)+',IF('+hc(X+7,fr)+'="",'+q(NO)+','+hc(X+7,fr)+')))');
      var sr='$'+A(E0+9+L6)+'$'+fr, tk='"/ "&'+N0+'&"'+AR+'"', wc='"*/ "&'+N0+'&"'+AR+'*"', p5='FIND('+tk+','+sr+')+LEN('+N0+')+5';
      N.set(E0+9+L6,fr,'',HX,'IF('+N0+'="","",IF(ISNUMBER(FIND('+tk+',INDEX('+KR+','+hc(E0,fr)+'))),INDEX('+KR+','+hc(E0,fr)+'),IF(COUNTIF('+KR+','+wc+')>1,"?",IFERROR(INDEX('+KR+',MATCH('+wc+','+KR+',0)),""))))');   // 제 줄에서 고른 것이 먼저. 다른 줄 두 곳에 남아 있으면 다시 고르게 함
      N.set(X+7,fr,u?u.st:'',HX,'IF('+N0+'="","",IF('+sr+'="?","",IFERROR(MID('+sr+','+p5+',FIND(" /",'+sr+','+p5+')-('+p5+')),IFERROR(INDEX('+hb(E0+2)+',MATCH('+N0+','+hb(E0+1)+',0))&"",""))))'); if(u) nK++;
      N.set(E0,fr,u?nK:'',HX,'IF('+N0+'="","",COUNTIF($'+A(X+3)+'$2:'+N0+',"?*"))');
      N.set(X+8+c,top+y,u?u.st||NO:'',HX,'$'+A(X+6)+'$'+fr); fr++; } }
    ds.forEach(function(z){ N.box(z.c1<0?9:11+z.c1,top+z.r1,z.c1<0?9:11+z.c2,top+z.r2,z.t,LB); }); sq.push(f+':'+l); r=top+a.rows+D+2; });
  var e2=r; N.cf+=cf(sq.join(' '),cs.st.map(function(s,i){ return [i,A(X+8)+sq[0].match(/\d+/)[0]+'='+q(s.n)]; }).concat([[bad,'OR('+A(X+8)+sq[0].match(/\d+/)[0]+'='+q(NO)+','+A(X+8)+sq[0].match(/\d+/)[0]+'='+q(DUP)+')']]));
  /* 오른쪽 표는 모두 같은 너비(12칸)를 나누어 씀 */
  var W12={1:[12],2:[6,6],3:[4,4,4],4:[3,3,3,3],5:[4,2,2,2,2],6:[2,2,2,2,2,2]}, split=function(n){ if(W12[n]) return W12[n]; var L=[], i; for(i=0;i<n;i++) L.push(Math.max(1,Math.floor(12/n)+(i<12%n?1:0))); return L; }, rowOf=function(ws,r,e){ var p=R, P=ws.map(function(w){ var o=[p,p+w-1]; p+=w; return o; }); return function(i,v,st,f){ N.box(P[i][0],r,P[i][1],e||r,v,st,f); return A(P[i][0])+r; }; };
  r=5; N.set(R,4,'위치별 수량',H2); var c1=rowOf([8,4],r); c1(0,'위치',HD); c1(1,'수량',HD); var p0=++r, vc=A(R+8); areas.forEach(function(a){ c1=rowOf([8,4],r); c1(0,a.n,TX); c1(1,cnt('area',a.n),{f:0},'COUNTIFS('+fg(1)+','+A(R)+r+','+fg(0)+',"?*")'); r++; }); c1=rowOf([8,4],r); c1(0,'합계',SUM); c1(1,items.length,SUM,'SUM('+vc+p0+':'+vc+(r-1)+')'); r+=2;
  /* 기타 재고 */
  N.set(R,r,'기타 재고',H2); r++; csStk(d.stock).forEach(function(t){ var one=t.rows.length===1&&!t.rows[0], off=one?0:1, nC=t.cols.length, ws=split(off+nC+(t.sum?1:0)), at0=one&&t.sum?0:t.sum?off+nC:-1, f0=off+(one&&t.sum?1:0), co=ws.map(function(w,i){ return R+ws.slice(0,i).reduce(function(s,v){ return s+v; },0); }), k=rowOf(ws,r); N.box(R,r,R-1+ws.reduce(function(s,v){ return s+v; },0),r,t.t,HD); r++;
    k=rowOf(ws,r); if(!one) k(0,'구분',SB); if(at0>=0) k(at0,t.sum,SB); t.cols.forEach(function(c,i){ meta.lab.push([k(f0+i,c,SB),c]); }); r++; var a=r, S=function(Q,C){ return Q.reduce(function(s,y){ return C.reduce(function(p,c){ return p+(+(t.v[y+'|'+c]||{}).v||0); },s); },0); };
    t.rows.forEach(function(y){ var k=rowOf(ws,r); if(!one) meta.lab.push([k(0,y,TX),y]); t.cols.forEach(function(c,i){ var x=t.v[y+'|'+c], v=x?x.v:'', z=k(f0+i,v===''?'':+v,IN); if(x) meta.stock.push([z,x.t,x.r,x.c]); }); if(at0>=0) k(at0,S([y],t.cols),SUM,'SUM('+A(co[f0])+r+':'+A(co[f0+nC-1])+r+')'); r++; });
    if(t.sum&&!one){ k=rowOf(ws,r); k(0,'합계',SUM); t.cols.concat(['']).forEach(function(c,i){ var z=A(co[f0+i]); k(f0+i,S(t.rows,c?[c]:t.cols),SUM,'SUM('+z+a+':'+z+(r-1)+')'); }); r++; } r++; });
  /* 입고·반출 */
  var ln=function(ws,L,st,e){ var k=rowOf(ws,r,e); L.forEach(function(v,i){ k(i,v,Array.isArray(st)?st[i]:st); }); }, w5=[2,1,1,4,4];
  N.box(R,r,R+11,r,'CSA 입고·반출',HD); r++; ln(w5,['Site 구분','입고','반출','입고 CSA','반출 CSA'],SB); r++;
  var by={}, ks=[]; d.log.slice().reverse().forEach(function(z){ if(z.kind!=='입고'&&z.kind!=='반출') return; if(!areas.some(function(a){ return (z.from||z.to).indexOf(a.n+' ')===0; })) return; var k=z.site||'Site 안 적음'; if(!by[k]){ by[k]={o:[],i:[]}; ks.push(k); } by[k][z.kind==='반출'?'o':'i'].push(z.no); });
  while(ks.length<8) ks.push(''); ks.forEach(function(k){ var b=by[k]||{o:[],i:[]}, e=r+Math.max(Math.ceil(b.i.length/3),Math.ceil(b.o.length/3),1)-1; ln(w5,[k,b.i.length||'',b.o.length||'',b.i.join(', '),b.o.join(', ')],[{w:1},{f:0},{f:0},{a:'left',w:1},{a:'left',w:1}],e); r=e+1; });
  /* 그날의 상·하차 (있을 때만) */
  var dq=(d.docks||[]).filter(function(z){ return areas.some(function(a){ return z.loc.indexOf(a.n+' ')===0; }); }), w6=[2,2,2,4,2]; if(dq.length){ r++; N.box(R,r,R+11,r,'CSA 상·하차',HD); r++; ln(w6,['시각','구분','CSA 번호','위치','이름'],SB); r++;
    dq.forEach(function(z){ ln(w6,[z.at.slice(11),z.k,z.no,z.loc,z.who],{f:'@'}); r++; }); }
  N.set(X,1,JSON.stringify(meta),{n:1,f:'x'});   // 고르는 목록에 쓰는 칸(HX)에는 이 서식을 쓰지 않음: 엑셀에서 목록까지 빈칸으로 보임
  return {b:B.blob([['_xlnm.Print_Area',CSN+'!$A$1:$'+A(R+11)+'$'+Math.max(r0+items.length+11,e2,r),0]]),skip:skip};
}
/* 앱에서 내려받은 일일재고 엑셀 읽기 */
function csMeta(W){ var m=null; Object.keys(W.T).forEach(function(n){ var v=W.T[n].val(csColL(CSH)+1); if(!m&&/^\{"v":[456],/.test(v)) try{ m=JSON.parse(v); m.S=W.T[n]; }catch(e){} }); return m; }
function csRead2(W){
  var meta=csMeta(W), S=meta.S, hr=0, col={}, L=[], T={}, seen={}, miss=[], no, fix=csNoFix, last=Math.max.apply(null,Object.keys(S.R).map(Number)), r, c;
  if(meta.v===5){ var e=meta.e, t=0; for(r=2;r<=last;r++){ no=fix(S.val(csColL(e+1)+r)); if(no) T[no]={st:S.val(csColL(e+2)+r),memo:S.val(csColL(e+3)+r)}; }
    var nr=0, chg=function(r){ var v=S.val('B'+r); return v===CSCH||v==='상태 바꾸기'; }; for(r=1;r<=last&&!chg(r);r++){ if(S.val('B'+r)==='새로 들어온 CSA') nr=r; var dv=nr&&r>nr+1?S.val('D'+r):'', sp=dv.indexOf(' '); if(sp>0&&(no=fix(dv.slice(0,sp)))) T[no]={st:dv.slice(sp+1),memo:S.val('E'+r)}; }
    for(r=1;r<=last;r++){ if(chg(r)){ t=r+2; break; } } if(!t) throw new Error('상태 바꾸기 표를 찾지 못했습니다. 표의 제목은 그대로 두어 주십시오.');
    for(r=t;r<=last&&S.val('B'+r)!=='CSA 목록';r++){ no=fix(S.val('C'+r)); if(!no) continue; T[no]=T[no]||{st:'',memo:''}; if(S.val('D'+r)) T[no].st=S.val('D'+r); if(S.val('E'+r)) T[no].memo=S.val('E'+r); } }
  else if(meta.v===6){ var e6=meta.e, h6=0, own={}, etc={}; for(r=2;r<=last;r++){ no=fix(S.val(csColL(e6+1)+r)); if(no) T[no]={st:S.val(csColL(e6+2)+r),memo:S.val(csColL(e6+3)+r)}; }
    for(r=1;r<=last&&!h6;r++) if(S.val('B'+r)==='CSA 목록') h6=r+2; if(!h6) throw new Error('CSA 목록을 찾지 못했습니다. 표의 제목은 그대로 두어 주십시오.');
    for(r=h6;r<=last;r++){ var dv=S.val('D'+r); if(dv.indexOf(' → ')<0) continue; no=fix(S.val('C'+r)); dv.split(' / ').forEach(function(p){ var k=p.indexOf(' → '), n=k>0?fix(p.slice(0,k)):'', v=p.slice(k+3).trim(); if(!n) return; if(n===no) own[n]=v; else (etc[n]=etc[n]||[]).push(v); }); }
    Object.keys(etc).concat(Object.keys(own)).forEach(function(n){ var v=own[n]||(etc[n].every(function(z){ return z===etc[n][0]; })?etc[n][0]:''); T[n]={st:v,memo:T[n]?T[n].memo:''}; }); }
  else {
  for(r=1;r<80&&!hr;r++) if([2,3,4,5,6,7].some(function(c){ return S.val(csColL(c)+r)==='CSA 번호'; })) hr=r; if(!hr) throw new Error('CSA 목록의 제목 줄을 찾지 못했습니다.'); for(c=2;c<8;c++) col[S.val(csColL(c)+hr)]=csColL(c); ['상태','메모'].forEach(function(k){ if(!col[k]) throw new Error('CSA 목록에 '+k+' 칸이 없습니다.'); });
  for(r=hr+1;r<=last;r++){ var no=fix(S.val(col['CSA 번호']+r)); if(!no) continue; if(T[no]&&T[no].st) continue; T[no]={st:S.val(col['상태']+r),memo:S.val(col['메모']+r)}; } }
  meta.inc.forEach(function(n){
    var a=cs.areas.filter(function(x){ return x.n===n; })[0], r=1, y; if(!a) throw new Error(n+': 앱에 없는 구역입니다. 엑셀을 새로 내려받아 주십시오.'); while(r<=last&&!((S.val('I'+r)===n||S.val('J'+r)===n)&&S.val('K'+(r+1))==='A')) r++; if(r>last) throw new Error(n+' 배치도를 찾지 못했습니다. 배치도 제목과 A, B, C 줄은 그대로 두어 주십시오.');
    var ds=csDoors(a), z=(meta.sz||{})[n], end=z?Math.min(z,a.rows):a.rows; for(y=1,r+=2;y<=end;r++){ if(!z&&y>1&&(r>last||!/^\d+$/.test(S.val('J'+r)))) break; if(r>last) throw new Error(n+' 배치도의 줄 번호가 빠졌습니다.'); if(S.val('J'+r)!==String(y)){ if(y>1||S.val('K'+r)==='A') throw new Error(n+' 배치도의 줄 번호가 빠졌습니다.'); continue; }
      for(var c=0;c<a.cols;c++){ if(csDoorAt(ds,c,y)) continue; var no=fix(S.val(csColL(11+c)+r)), k=String.fromCharCode(65+c)+y; if(!no) continue; if(seen[no]) throw new Error(no+'이(가) 배치도에 두 번 있습니다. ('+seen[no]+', '+n+' '+k+')'); seen[no]=n+' '+k; if(!T[no]||!T[no].st){ miss.push(no); continue; } L.push({no:no,area:n,slot:k,st:T[no].st,memo:T[no].memo}); } y++; } });
  if(miss.length) throw new Error((meta.v===5?(meta.nw?'새로 들어온 CSA 표':'상태 바꾸기 표'):'CSA 목록')+'에서 상태를 골라 주십시오: '+miss.slice(0,6).join(', ')+(miss.length>6?' 외 '+(miss.length-6)+'대':''));
  var move=meta.lab.some(function(q){ return S.val(q[0])!==q[1]; }), K={}; cs.stock.forEach(function(x){ K[[x.t,x.r,x.c].join('|')]=x; });
  return {v:2,day:meta.day,inc:meta.inc,items:L,move:move,stock:move?[]:meta.stock.map(function(q){ var x=K[q.slice(1).join('|')], v=S.val(q[0]).replace(/[,\s]/g,''); return x&&v!==x.v?{t:x.t,r:x.r,c:x.c,v:v,was:x.v}:null; }).filter(Boolean)};
}
function csUpload(){
  var fst=!cs.ready, m=modal('<h2>'+(fst?'엑셀로 배치도 만들기':'엑셀 올리기')+'</h2><p class="kinfo">'+(fst?'일일재고 엑셀에서 창고, 칸, CSA 번호, 상태를 읽습니다.':'앱에서 내려받은 일일재고 엑셀을 PC에서 고쳤을 때 씁니다. 고친 CSA 목록과 기타 재고 숫자가 앱에 반영됩니다.')+'</p><label class="btn full ghost" id="cuL"><input type="file" id="cuF" accept=".xlsx" hidden><span>파일 선택</span></label><div id="cuB"></div><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="hX">닫기</button><button class="btn" id="hG" disabled>적용</button></div>',{locked:true,nofocus:true}), d=null, seq=0;
  $('hX').onclick=function(){ m.close(); };
  $('cuF').onchange=function(){ var f=this.files[0], me=++seq; this.value=''; if(!f) return; d=null; $('hG').disabled=true; $('hE').textContent=''; $('cuB').innerHTML='<p class="kinfo">읽는 중…</p>'; $('cuL').querySelector('span').textContent=f.name;
    Promise.all([new Response(f).arrayBuffer().then(csOpen),fst?null:call('getCsa',token)]).then(function(q){ if(me!==seq||!$('cuB')) return; var W=q[0], h=''; if(q[1]&&q[1].ok) cs=q[1];
      if(fst){ if(csMeta(W)) throw new Error('처음에는 기존에 쓰시던 일일재고 엑셀을 선택해 주십시오.'); d=csRead(W); h='<ul class="ku-l">'+d.areas.map(function(a){ return '<li><b>'+esc(a.n)+'</b><span>'+d.items.filter(function(x){ return x.area===a.n; }).length+'대</span></li>'; }).join('')+'</ul><div class="ku-h">전체 '+d.items.length+'대, 상태 '+d.st.length+'가지</div>'; }
      else { if(!csMeta(W)) throw new Error('앱에서 내려받은 일일재고 엑셀이 아닙니다. 엑셀 받기로 받은 파일을 고쳐서 올려 주십시오.'); d=csRead2(W);
        var was={}, nw={}, C={in:[],from:[],out:[],mv:[],st:[],memo:[]}, far={}; cs.items.forEach(function(x){ if(d.inc.indexOf(x.area)>=0) was[x.no]=x; else far[x.no]=x; }); d.items.forEach(function(x){ nw[x.no]=x; var o=was[x.no]; if(!o&&far[x.no]) C.from.push(x.no+' ('+far[x.no].area+')'); else if(!o) C.in.push(x.no); else { if(o.area!==x.area||o.slot!==x.slot) C.mv.push(x.no); if(o.st!==x.st) C.st.push(x.no); if(o.memo!==x.memo) C.memo.push(x.no); } }); Object.keys(was).forEach(function(k){ if(!nw[k]) C.out.push(k); });
        var li=[['새로 들어감','in'],['다른 창고에서 옮겨 옴','from'],['빠짐','out'],['위치 바뀜','mv'],['상태 바뀜','st'],['메모 바뀜','memo']].filter(function(k){ return C[k[1]].length; }).map(function(k){ var z=C[k[1]]; return '<li><b>'+k[0]+' '+z.length+'대</b><span>'+esc(z.slice(0,4).join(', '))+(z.length>4?' 외':'')+'</span></li>'; }).concat(d.stock.map(function(x){ return '<li><b>'+esc([x.t,x.r,x.c].filter(Boolean).join(' '))+'</b><span>'+esc((x.was||'빈칸')+' → '+(x.v||'빈칸'))+'</span></li>'; }));
        h=(li.length?'<ul class="ku-l">'+li.join('')+'</ul>':'<div class="ku-h">앱과 다른 내용이 없습니다.</div>')+(d.move?'<div class="ku-w"><b>기타 재고 숫자는 읽지 못했습니다.</b><p>기타 재고 표의 위치가 바뀌었습니다. 기타 재고는 앱에서 고쳐 주십시오.</p></div>':'')+(li.length?'<div class="ku-w"><b>'+esc(+d.day.slice(5,7)+'월 '+ +d.day.slice(8)+'일')+'에 내려받은 파일입니다.</b><p>그 뒤에 앱에서 바꾼 내용도 이 엑셀에 맞춰집니다. 위 목록을 확인한 뒤 적용해 주십시오.</p></div>':''); if(!li.length) d=null; }
      $('cuB').innerHTML=h; $('hG').disabled=!d; })
      .catch(function(e){ if(me!==seq||!$('cuB')) return; d=null; $('cuB').innerHTML=''; $('hE').textContent=/[가-힣]/.test(e.message||'')?e.message:KU_BAD; }); };
  $('hG').onclick=function(){ hzSend(this,$('hE'),'importCsa',d,function(r){ m.close(); csArea=null; csMv=null; if(D) D.csa=true; toast(fst?'CSA '+r.n+'대를 넣었습니다.':'엑셀 내용을 반영했습니다.'); csLoad(true); }); };
}
function csDown(day,btn,pick){
  if(csJ.length){ toast('저장 중입니다. 잠시 후 다시 눌러 주십시오.'); return; }
  if(!pick){ csPick(cs.areas,function(L){ csDown(day,btn,L); }); return; }
  var t=btn.textContent; btn.disabled=true; btn.textContent='만드는 중…';
  Promise.all([call('getCsaDay',token,day),call('getCsa',token)]).then(function(r){ r.forEach(function(x){ if(!x.ok) throw new Error(x.message); }); cs=r[1]; var q=csXlsx(r[0],pick); return zipPack(q.b).then(function(bz){ saveBlob({blob:bz,name:day.slice(2).replace(/-/g,'.')+'_일일재고관리.xlsx'}); toast('엑셀을 내려받았습니다.'+(q.skip?' 고르지 않은 구역의 CSA '+q.skip+'대는 뺐습니다.':'')); }); })
    .catch(function(e){ console.error(e); toast(/[가-힣]/.test(e.message||'')?e.message:'엑셀을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.'); }).then(function(){ btn.disabled=false; btn.textContent=t; });
}

/* =====================================================================
   개선 제안 (익명)
   · 접수 → 검토중 → 처리중 → 완료. 관리자가 답변과 함께 개선 후 사진을 올릴 수 있음
   ===================================================================== */
function renderVoice(){
  var u=D.user;
  var h='<div class="page-h"><h1>개선 제안</h1></div>';
  h+='<div class="notice"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'+
     '<div>익명으로 접수되며 작성자 정보는 저장되지 않습니다.</div></div>';
  if(!D.posts){ h+='<div class="card empty">직원 로그인 후 이용할 수 있습니다.</div>'; $('main').innerHTML=h; return; }
  var sts=['전체'].concat(D.config.statuses);
  h+='<div class="filters">'+sts.map(function(s){
    var n=s==='전체'?D.posts.length:D.posts.filter(function(p){return p.status===s;}).length;
    return '<button data-f="'+esc(s)+'" class="'+(s===postFilter?'on':'')+'">'+esc(s)+' '+n+'</button>';}).join('')+'</div>';
  var list=D.posts.filter(function(p){return postFilter==='전체'||p.status===postFilter;});
  if(!list.length) h+='<div class="card empty">등록된 제안이 없습니다.</div>';
  list.forEach(function(p){ h+=postCard(p,true); });
  if(can('post')) h+='<button class="btn fab" id="writeBtn">제안 등록</button>';
  $('main').innerHTML=h;
  document.querySelectorAll('[data-f]').forEach(function(b){ b.onclick=function(){postFilter=b.dataset.f;renderVoice();}; });
  if($('writeBtn')) $('writeBtn').onclick=openWrite;
  bindPosts();
}
function postCard(p,expandable){
  var open=expandable&&openPost===p.id, admin=can('answer');
  var h='<div class="card post" data-id="'+esc(p.id)+'"'+(expandable?'':' data-link="1"')+'>'+
    '<div class="post-h"><div><div class="post-t">'+(p.visible?'':'<span class="chip st-N">숨김</span> ')+esc(p.title)+'</div>'+
    '<div class="post-m"><span class="cat">'+esc(p.category)+'</span><span>No.'+esc(p.id)+'</span><span>'+esc(p.date.slice(0,10))+'</span>'+
    (p.n||p.dn?'<span>사진 '+((p.n||0)+(p.dn||0))+'</span>':'')+(p.comments.length?'<span>답변 '+p.comments.length+'</span>':'')+'</div></div>'+
    '<span class="chip ps-'+esc(p.status)+'">'+esc(p.status)+'</span></div>';
  if(open){
    var pv=function(k,n){ var t=''; for(var i=0;i<(n||0);i++) t+='<div class="hz-ph" data-stop="1" data-pv="'+k+'_'+i+'">'+hzImg('','사진')+'</div>'; return n?'<div class="hz-g">'+t+'</div>':''; }, si=['접수','검토중','처리중','완료'].indexOf(p.status);
    if(si>=0) h+='<ol class="ps-s">'+['접수','검토','처리','완료'].map(function(t,i){ return '<li class="'+(i<=si?'on':'')+(i===si?' cur':'')+'"'+(i===si?' aria-current="step"':'')+'>'+t+'</li>'; }).join('')+'</ol>';
    h+='<div class="post-body"><h3>불편한 점</h3><p class="esc-nl">'+esc(p.body)+'</p>'+(p.idea?'<h3>바라는 점</h3><p class="esc-nl">'+esc(p.idea)+'</p>':'')+pv(0,p.n)+(p.dn?'<h3>개선 후</h3>'+pv(1,p.dn):'')+'</div>';
    h+='<div class="timeline">';
    if(!p.comments.length) h+='<div class="muted">등록된 답변이 없습니다.</div>';
    p.comments.forEach(function(c){
      h+='<div class="cm"><div class="h"><b>'+esc(c.author)+'</b><span>'+esc(c.date)+'</span></div>'+
        (c.text?'<div class="x esc-nl">'+esc(c.text)+'</div>':'')+
        (c.status?'<div class="chg">상태 변경 → <span class="chip ps-'+esc(c.status)+'">'+esc(c.status)+'</span></div>':'')+'</div>';
    });
    h+='</div>';
    if(admin){
      h+='<div class="admin-box" data-stop="1"><div class="row">관리자 답변 · 상태 <select id="stSel">'+
        D.config.statuses.map(function(s){return '<option'+(s===p.status?' selected':'')+'>'+esc(s)+'</option>';}).join('')+'</select></div>'+
        '<textarea class="inp" id="cmTxt" placeholder="답변 내용 입력"></textarea><label class="f">개선 후 사진 (선택)</label><div id="hP"></div>'+
        '<div class="row" style="margin:10px 0 0;justify-content:space-between"><button class="btn sm ghost" id="visBtn">'+(p.visible?'숨기기':'다시 공개')+'</button><button class="btn sm" id="cmBtn">답변 등록</button></div></div>';
    }
  }
  return h+'</div>';
}
function bindPosts(){
  var ap=[], apk=$('cmBtn')?hzPicker($('hP'),ap,4):null;
  document.querySelectorAll('[data-pv]').forEach(function(b){ var a=b.dataset.pv.split('_'), k=token+'p'+openPost+'_'+b.dataset.pv; (hzPhotoCache[k]||(hzPhotoCache[k]=call('getPostPhoto',token,openPost,+a[0],+a[1]).then(function(r){ if(!r.ok) throw 0; return r.data; }).catch(function(e){ delete hzPhotoCache[k]; throw e; }))).then(function(d){ b.innerHTML='<img src="data:image/jpeg;base64,'+d+'" alt="사진">'; }).catch(function(){}); });
  document.querySelectorAll('.post').forEach(function(el){
    el.addEventListener('click',function(e){
      if(e.target.closest('[data-stop]')) return;
      if(el.dataset.link){ openPost=el.dataset.id; go('voice'); return; }
      openPost = openPost===el.dataset.id ? null : el.dataset.id; renderVoice();
      var t=document.querySelector('.post[data-id="'+openPost+'"]'); if(t) t.scrollIntoView({block:'start',behavior:'smooth'});
    });
  });
  if($('cmBtn')) $('cmBtn').onclick=function(){
    var txt=$('cmTxt').value.trim(), st=$('stSel').value;
    var p=D.posts.filter(function(x){return x.id===openPost;})[0];
    if(apk.busy()){toast('사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.');return;}
    if(!txt&&st===p.status){toast('답변을 입력하거나 상태를 변경해 주십시오.');return;}
    var b=this; b.disabled=true;
    call('addComment',token,openPost,txt,st,ap).then(function(r){ if(!r.ok){ b.disabled=false; toast(r.message); return; } afterWrite('답변이 등록되었습니다.')(r); }).catch(function(){ b.disabled=false; toast('등록하지 못했습니다. 다시 시도해 주십시오.'); });
  };
  if($('visBtn')) $('visBtn').onclick=function(){
    var p=D.posts.filter(function(x){return x.id===openPost;})[0];
    call('setPostVisible',token,openPost,!p.visible).then(afterWrite(p.visible?'숨김 처리되었습니다.':'공개로 변경되었습니다.'));
  };
}
function afterWrite(msg){
  return function(r){
    if(!r.ok){toast(r.message||'처리하지 못했습니다.');renderVoice();return;}
    toast(msg); refreshPosts();
  };
}
function refreshPosts(){
  loading(true);
  call('getPosts',token).then(function(r){ loading(false); if(r.ok){D.posts=r.posts;} go('voice'); })
    .catch(function(){loading(false);toast('화면을 새로 고치지 못했습니다. 잠시 후 다시 시도해 주십시오.');});
}
function openWrite(){
  var pics=[], cid=newCid(), m=modal('<h2>개선 제안 등록</h2><p class="muted" style="margin-top:4px">익명으로 접수됩니다. 사진에 얼굴이나 이름이 나오지 않게 해 주십시오.</p>'+
    '<label class="f">분류</label><div class="hz-s" id="wCat">'+D.config.categories.map(function(c){ return '<button type="button" data-v="'+esc(c)+'">'+esc(c)+'</button>'; }).join('')+'</div>'+
    '<label class="f" for="wTitle">제목</label><input class="inp" id="wTitle" maxlength="80" placeholder="예: 지게차 후방 카메라 설치">'+
    '<label class="f" for="wBody">지금 불편한 점</label><textarea class="inp" id="wBody" maxlength="2000" placeholder="예: 후진할 때 뒤쪽 사람이 잘 보이지 않음"></textarea>'+
    '<label class="f" for="wIdea">바라는 점 (선택)</label><textarea class="inp" id="wIdea" maxlength="1000" placeholder="예: 후방 카메라나 거울을 달면 좋겠음"></textarea>'+
    '<label class="f">사진 (선택)</label><div id="wP"></div><div class="err" id="hE" role="alert"></div><div class="acts"><button class="btn ghost" id="wCancel">취소</button><button class="btn" id="wSend">등록</button></div>',{locked:true,nofocus:true}), cat='';
  var pk=hzPicker($('wP'),pics,4);
  $('wCat').querySelectorAll('button').forEach(function(b){ b.onclick=function(){ cat=b.dataset.v; $('wCat').querySelectorAll('button').forEach(function(c){ c.classList.toggle('on',c===b); }); }; });
  $('wCancel').onclick=function(){ if((pics.length||$('wTitle').value.trim()||$('wBody').value.trim())&&!confirm('입력한 내용이 사라집니다. 닫으시겠습니까?')) return; m.close(); };
  $('wSend').onclick=function(){
    var t=$('wTitle').value.trim(), b=$('wBody').value.trim(), e=!cat?'분류를 선택해 주십시오.':!t?'제목을 입력해 주십시오.':!b?'불편한 점을 입력해 주십시오.':pk.busy()?'사진을 준비하고 있습니다. 잠시 후 다시 눌러 주십시오.':'';
    if(e){ $('hE').textContent=e; return; }
    hzSend(this,$('hE'),'addPost',{category:cat,title:t,body:b,idea:$('wIdea').value.trim(),photos:pics,cid:cid},function(r){ m.close(); postFilter='전체'; openPost=r.id; toast('제안이 등록되었습니다.'); refreshPosts(); });
  };
}

/* ---------- 시작: 로그인 유지 확인 ---------- */
(function(){ var st=store(), ss=sstore(), t=(st&&st.getItem(TOKEN_KEY))||(ss&&ss.getItem(TOKEN_KEY)); if(FIELD&&t==='guest') t=null; viewTake(); if(t){token=t;enter();} else { viewOld=null; clearShell(); } })();
