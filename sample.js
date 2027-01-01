/* 직원용 앱 예시 화면 (sample.html)
   서버 코드(apps-script/Code.gs)를 이 브라우저 안에서 가짜 시트로 실행함.
   · 실제 시트, 로그인 정보, 휴대폰 저장 공간은 읽지도 쓰지도 않음. 새로고침하면 처음 상태로 돌아감
   · 이름·품번·수량은 모두 임의로 만든 것. 실제 자료를 넣지 말 것 (공개 저장소) */
(function(){
  var S=window.SAMPLE, KST=9*36e5, LQ=(location.search.match(/[?&]learn=(\w+)/)||[])[1]||(/[?&]csa=1/.test(location.search)?'csa':''), EZ=!!LQ;
  /* 저장 공간: 메모리만 사용 */
  function box(){ var m={}; return {getItem:function(k){ return k in m?m[k]:null; },setItem:function(k,v){ m[k]=String(v); },removeItem:function(k){ delete m[k]; }}; }
  S.store=box(); S.sstore=box(); S.db='fuelcell_sample'; try{ indexedDB.deleteDatabase(S.db); }catch(e){}

  /* ---------- 가짜 구글 시트 ---------- */
  function stamp(d,f){ var i=new Date(d.getTime()+KST).toISOString(); return f.replace('yyyy',i.slice(0,4)).replace('MM',i.slice(5,7)).replace('dd',i.slice(8,10)).replace('HH',i.slice(11,13)).replace('mm',i.slice(14,16)).replace('ss',i.slice(17,19)); }
  var sheets={}, files={}, folders={}, props={}, cache={}, seq=0;
  function plain(v){ return typeof v==='string'&&v[0]==="'"?v.slice(1):v; }
  function mkSheet(name,rows){
    var g=rows.map(function(r){ return r.slice(); }), blank=function(v){ return v===''||v==null; };
    var sh={name:name,g:g,
      getLastRow:function(){ var n=g.length; while(n>0&&g[n-1].every(blank)) n--; return n; },
      getLastColumn:function(){ return Math.max.apply(null,[0].concat(g.map(function(r){ var n=r.length; while(n>0&&blank(r[n-1])) n--; return n; }))); },
      getRange:function(r,c,nr,nc){ return mkRange(sh,r,c,nr||1,nc||1); },
      getDataRange:function(){ return mkRange(sh,1,1,Math.max(1,sh.getLastRow()),Math.max(1,sh.getLastColumn())); },
      appendRow:function(v){ g.splice(sh.getLastRow(),0,v.map(plain)); }, deleteRow:function(r){ g.splice(r-1,1); },
      setFrozenRows:function(){}, getMaxColumns:function(){ return 60; }, insertColumnsAfter:function(){}, getMaxRows:function(){ return 1e5; }, insertRowsAfter:function(){} };
    return sh;
  }
  function mkRange(sh,r,c,nr,nc){
    var R={getValues:function(){ var o=[]; for(var i=0;i<nr;i++){ var w=[]; for(var j=0;j<nc;j++){ var v=(sh.g[r+i-1]||[])[c+j-1]; if(v==null) v=''; if(typeof v==='string'&&v.trim()!==''&&!isNaN(Number(v))&&!/^0\d/.test(v)) v=Number(v); w.push(v); } o.push(w); } return o; },
      getDisplayValues:function(){ return R.getValues().map(function(w){ return w.map(function(v){ return v instanceof Date?stamp(v,'yyyy-MM-dd HH:mm'):typeof v==='number'?String(Math.round(v*1e6)/1e6):String(v); }); }); },
      getValue:function(){ return R.getValues()[0][0]; }, getFormulas:function(){ return R.getValues().map(function(w){ return w.map(function(){ return ''; }); }); },
      setValue:function(v){ return R.setValues([[v]]); },
      setValues:function(vs){ vs.forEach(function(w,i){ while(sh.g.length<r+i) sh.g.push([]); var row=sh.g[r+i-1]; w.forEach(function(v,j){ while(row.length<c+j) row.push(''); row[c+j-1]=plain(v); }); }); return R; },
      clearContent:function(){ return R.setValues(R.getValues().map(function(w){ return w.map(function(){ return ''; }); })); }, clearDataValidations:function(){ return R; }, setFontWeight:function(){ return R; }};
    return R;
  }
  function blob(b,mime,name){ var o={getName:function(){ return name; },getContentType:function(){ return mime; },getBytes:function(){ return b; },setName:function(n){ name=n; return o; }}; return o; }
  function folder(name){ var id='d'+(++seq), f={getId:function(){ return id; },getName:function(){ return name; },createFile:function(b){ var k='f'+(++seq); files[k]=b; return {getId:function(){ return k; }}; },
    getFoldersByName:function(){ return {hasNext:function(){ return false; }}; },createFolder:folder}; folders[id]=f; return f; }
  var ss={getUrl:function(){ return ''; },getSheetByName:function(n){ return sheets[n]||null; },insertSheet:function(n){ return sheets[n]=mkSheet(n,[[]]); },deleteSheet:function(x){ delete sheets[x.name]; },getSpreadsheetTimeZone:function(){ return 'Asia/Seoul'; }};
  function no(){ throw new Error('예시 화면에서는 쓸 수 없는 기능입니다.'); }
  var G={
    SpreadsheetApp:{openById:function(){ return ss; },flush:function(){}},
    PropertiesService:{getScriptProperties:function(){ return {getProperty:function(k){ return k in props?props[k]:null; },setProperty:function(k,v){ props[k]=v; },deleteProperty:function(k){ delete props[k]; },getProperties:function(){ return Object.assign({},props); }}; }},
    CacheService:{getScriptCache:function(){ return {get:function(k){ return k in cache?cache[k]:null; },put:function(k,v){ cache[k]=v; },getAll:function(ks){ var o={}; ks.forEach(function(k){ if(k in cache) o[k]=cache[k]; }); return o; },putAll:function(o){ Object.assign(cache,o); },remove:function(k){ delete cache[k]; }}; }},
    LockService:{getScriptLock:function(){ return {waitLock:function(){},releaseLock:function(){}}; }},
    Utilities:{getUuid:function(){ return 's'+(++seq)+Math.random().toString(36).slice(2); },formatDate:function(d,z,f){ return stamp(d,f); },
      computeDigest:function(a,s){ var o=[], h=2166136261; for(var k=0;k<32;k++){ for(var i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i)^k,16777619); o.push((h&255)-128); } return o; },   // 예시 계정용. 실제 비밀번호에는 쓰지 않음
      DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},base64Decode:function(t){ var b=atob(t), a=new Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; },
      base64Encode:function(a){ var s=''; for(var i=0;i<a.length;i+=8192) s+=String.fromCharCode.apply(null,a.slice(i,i+8192).map(function(x){ return x&255; })); return btoa(s); },newBlob:blob},
    DriveApp:{createFolder:folder,getFolderById:function(id){ return folders[id]; },getFileById:function(id){ if(!files[id]) no(); return {getBlob:function(){ return files[id]; },setTrashed:function(v){ if(v) delete files[id]; },moveTo:function(){},getAs:no}; }},
    UrlFetchApp:{fetch:no}, ScriptApp:{getOAuthToken:function(){ return ''; }}, MailApp:{getRemainingDailyQuota:function(){ return 0; },sendEmail:function(){}}, Session:{getEffectiveUser:function(){ return {getEmail:function(){ return ''; }}; }}, Logger:{log:function(){}},
    ContentService:{createTextOutput:function(t){ return {t:t,setMimeType:function(){ return this; }}; },MimeType:{JSON:1}}
  };
  var server;
  function post(fn,args){ return JSON.parse(server.doPost({postData:{contents:JSON.stringify({action:fn,args:args})}}).t); }
  S.call=function(fn,args){ return new Promise(function(ok){ setTimeout(function(){ ok(post(fn,args)); },80); }); };

  /* ---------- 예시 자료 ---------- */
  var ID={admin:'S01',staff:'S05',other:'S08'}, T={};
  function run(fn){ var r=post(fn,[].slice.call(arguments,1)); if(r&&r.ok===false) throw new Error(fn+': '+r.message); return r; }
  function login(k){ return T[k]=run('login',ID[k],'sample').token; }
  function pic(n){ return fetch('sample/'+n+'.jpg').then(function(r){ if(!r.ok) throw new Error(n); return r.blob(); }).then(function(b){ return new Promise(function(ok,bad){ var f=new FileReader(); f.onerror=bad; f.onload=function(){ var u=f.result, i=new Image(); i.onerror=bad; i.onload=function(){ var c=document.createElement('canvas'), w=200; c.width=w; c.height=Math.round(i.height*w/i.width); c.getContext('2d').drawImage(i,0,0,c.width,c.height); var t=c.toDataURL('image/jpeg',.6); ok([n,{data:u.split(',')[1],thumb:t.length<=11000?t:''}]); }; i.src=u; }; f.readAsDataURL(b); }); }); }
  function seed(P){
    var now=new Date(), month=stamp(now,'yyyy-MM-'), today=+stamp(now,'dd'), back=function(n){ var d=today-n; return month+('0'+(d<1?1:d)).slice(-2); }, last=stamp(new Date(new Date(month+'15T00:00:00Z').getTime()-30*864e5),'yyyy-MM-');
    var g=function(n){ return [P[n]]; }, hz=function(){ return sheets['잠재위험'].g; };
    var add=function(d,o,img,act,n1,n2){ var r=run('addHazard',T.staff,Object.assign({photos:g(img+'0')},o)), q; if(act) run('doneHazard',T.other,Object.assign({id:r.id,action:act,photos:g(img+'1')},o.done||{})); q=hz().filter(function(x){ return String(x[0])===String(r.id); })[0]; q[2]=back(d)+' 09:10'; if(act) q[11]=back(Math.max(0,d-1))+' 15:00'; };
    add(9,{area:'물류창고',kind:'지게차',issue:'(예시) 교차 지점에서 지게차와 보행자가 마주침',why:'랙에 가려 서로 보이지 않음'},'fork','정지선을 긋고 보행 통로를 따로 표시함');
    add(8,{type:'S',area:'공장동',kind:'정돈',issue:'(예시) 공구함에 공구가 섞여 있음',why:'공구마다 정해진 자리가 없음',done:{keep:'매일 퇴근 전 빈자리 확인'}},'tool','공구 모양대로 자리를 만들고 번호를 붙임');
    add(6,{type:'M',area:'물류창고',kind:'오불출',part:'EX-1003',qty:'2',issue:'(예시) 비슷한 품번을 잘못 불출함',done:{why:'품번 끝자리만 다른 자재가 나란히 있음',noti:'생산 담당 / 당일'}},'label','바른 자재로 교체함. 라벨에 색 띠를 붙이고 자리를 떨어뜨림');
    add(4,{area:'공장동',kind:'환경',issue:'(예시) 배관에서 물이 떨어져 바닥이 젖음',why:'지나가다 미끄러질 수 있음'},'leak','연결부를 고치고 받침대를 설치함');
    add(2,{type:'S',area:'물류창고',kind:'정리',issue:'(예시) 통로에 자재가 놓여 있음',why:'임시로 둘 자리가 없음'},'aisle');
    add(1,{area:'물류창고',kind:'설비',issue:'(예시) 지게차가 부딪혀 랙 기둥이 휨',why:'랙이 무너질 수 있음'},'hit');
    ['1호기','2호기','3호기'].forEach(function(n,i){ run('saveFork',T.admin,{name:n,memo:['물류창고 / 전동','물류창고 / 전동','공장동 / 디젤'][i],ton:['2.5 Ton','2.5 Ton','3 Ton'][i],no:'EX-0'+(i+1),drv:'직원05'}); });
    var SG='60,40 70,90 78,130;60,60 110,50 130,60 120,95 85,105;150,40 150,140;150,85 185,80;205,55 240,50 232,95 205,100 205,55;190,130 220,126 255,132', fi=run('getForks',T.staff).items, fl=function(){ return sheets['지게차점검'].g; };
    var chk=function(day,f,k,who,tm){ run('addForkCheck',T[who],k==='off'?{fork:f,off:true}:{fork:f,items:fi.map(function(t,i){ return [t,k==='bad'&&i===9?0:1]; }),note:k==='bad'?'(예시) 후진 경보음이 울리지 않음':'',photos:g('fork0'),sign:SG}); var q=fl()[fl().length-1]; q[1]=day; q[2]=tm; if(k==='bad'){ run('confirmForkCheck',T.admin,{id:q[0],how:'자체 수리'}); run('fixForkCheck',T.other,{id:q[0],note:'(예시) 경보기를 교체하고 소리를 확인함',photos:g('fork1')}); q[11]=day+' 09:20'; q[18]=day+' 08:05'; } };
    for(var a=1;a<today;a++){ var da=month+('0'+a).slice(-2), w=new Date(da+'T00:00:00Z').getUTCDay(); if(w===0||w===6) continue; chk(da,'1','ok','staff','07:4'+a%10); chk(da,'2',a===today-3||(today<5&&a===1)?'bad':'ok','other','07:5'+a%10); chk(da,'3',a%4===0?'off':'ok','other','07:5'+a%10); }
    run('addForkCheck',T.other,{fork:'1',items:fi.map(function(t){ return [t,1]; }),photos:g('fork0'),sign:SG});
    run('addForkCheck',T.other,{fork:'3',items:fi.map(function(t,i){ return [t,i===13?0:1]; }),note:'(예시) 마스트 아래로 기름이 조금씩 샘',photos:g('leak0'),sign:SG});
    var cn=0, ca=[['A창고',6,'위A=출입문, 우3:우5=셔터문'],['B창고',4,'C4:D4=게시판'],['야외 보관',5]].map(function(a){ return {n:'(예시) '+a[0],rows:a[1],cols:6,door:a[2]||''}; }), cst=[['검사 대기','#7EC8E3'],['출하 대기','#F0A848'],['수리 필요','#E86A5C'],['보관 요청','#C9CDD6']].map(function(q){ return {n:q[0],c:q[1]}; }), ci=[];
    ca.forEach(function(a,i){ for(var r=1;r<=a.rows;r++) for(var c=0;c<6;c++) if((r*7+c*5+i)%3&&!(i===1&&r===4&&(c===2||c===3))) ci.push({no:'EX'+(101+cn++),area:a.n,slot:'ABCDEF'[c]+r,st:cst[(r+i+(c>3?1:0))%4].n}); }); if(EZ){ ci=[]; [[0,'A1 A2 A3 A4 B1 B2 B3 C1 C3 C4 C5 C6 D1 D2'],[1,'A1 A2 B1'],[2,'A1']].forEach(function(z){ z[1].split(' ').forEach(function(s,i){ ci.push({no:'EX'+(101+ci.length),area:ca[z[0]].n,slot:s,st:cst[s.charCodeAt(0)%4].n}); }); }); }
    run('importCsa',T.admin,{areas:ca,st:cst,items:ci,stock:[['(예시) 보관함','','사용 중',12],['(예시) 보관함','','수리 필요',3],['(예시) 운반대','사용 중','대형',20],['(예시) 운반대','사용 중','소형',8],['(예시) 운반대','고장','대형',1],['(예시) 운반대','고장','소형',0]].map(function(q){ return {t:q[0],r:q[1],c:q[2],v:q[3],sum:'합계',own:q[0]==='(예시) 보관함'}; })});
    if(EZ){ run('saveFork',T.admin,{name:'4호기',memo:'공장동 / 전동',ton:'2.5 Ton',no:'EX-04',drv:'직원05'}); if(LQ==='req') run('addCsaReq',T.admin,{from:'(예시) 생산팀',list:[{no:'EX201',k:'하차',w:'Cart 하차/회수',to:'(예시) 1공정'},{no:'EX103',k:'상차',w:'Cart 상차',to:'(예시) 1공정'}]}); }
    if(!EZ){ var gc=run('getCsa',T.staff), q1=gc.items[3]; run('saveCsa',T.staff,{op:'edit',id:q1.id,st:'출하 대기',memo:''}); q1=gc.items[8]; run('saveCsa',T.other,{op:'out',id:q1.id,site:'(예시) 현장 1',memo:'',dock:'상차'}); run('saveCsa',T.staff,{op:'dock',id:gc.items[10].id,dock:'하차'}); q1=gc.items[14]; run('saveCsa',T.other,{op:'move',id:q1.id,area:gc.items[8].area,slot:gc.items[8].slot}); run('addCsaReq',T.admin,{from:'(예시) 생산팀',list:[{no:gc.items[2].no,k:'상차',w:'Cart 상차',to:'(예시) 1공정'},{no:gc.items[6].no,k:'상차',w:'Cart 상차',to:'(예시) 1공정'}]}); }
    var K=[['육각볼트 M8','bolt'],['평와셔 M8','washer'],['가스켓','gasket'],['호스 클램프','clamp'],['커넥터','conn'],['고정 브래킷','bracket'],['고무 호스','hose'],['필터','filter']];
    var rows=K.concat(K).map(function(k,i){ return ['EX-'+(1001+i),'(예시) '+k[0]+(i>7?' (B형)':''),'ABCD'[i>>2]+'-0'+(1+(i&3))+'-01',i<8?[120,500,36,64,45,18,22,30][i]:10]; }); rows.push(['EX-1001','(예시) 육각볼트 M8','D-05-02',10]);
    var cnt=function(id,i,v,who,memo){ run('saveStock',T[who],{id:id,p:rows[i][0],n:i+1,counts:[{n:i+1,qty:v}],memo:memo||''}); };
    var old=run('startStock',T.admin,{title:'(예시) 지난달 정기 재고실사',mode:'loc',rows:rows}).id; rows.forEach(function(r,i){ cnt(old,i,i===4?r[3]-2:r[3],i%2?'other':'staff',i===4?'빈 상자가 섞여 있었음':''); }); run('endStock',T.admin,old);
    sheets['실사_'+old].g.slice(1).forEach(function(q){ q[10]=last+'25 14:20'; }); sheets['재고실사'].g.forEach(function(q){ if(String(q[0])===old){ q[3]=last+'25 09:00'; q[6]=last+'25 17:30'; } });
    K.forEach(function(k,i){ [i,i+8].forEach(function(n){ if(n!==9&&n!==14) run('addPartPhoto',T.admin,Object.assign({p:rows[n][0],cid:'s'+n},P['p_'+k[1]])); }); });
    var id=run('startStock',T.admin,{title:'(예시) 이번 달 정기 재고실사',mode:'loc',rows:rows}).id;
    for(var i=0;i<8;i++) cnt(id,i,i===2?33:i===5?20:rows[i][3],i<4?'staff':'other',i===5?'옆 칸도 찾아봄':'');
    run('claimStock',T.other,id,rows[11][0],12);
    [['안전','(예시) 지게차 작업 전 점검','1. 타이어와 포크 상태를 봅니다.\n2. 브레이크, 경적, 후진 경보음을 확인합니다.\n3. 주변에 사람이 없는지 보고 출발합니다.',['fork1']],['교육자료','(예시) 재고실사 하는 방법','1. 위치 순서대로 품번을 누릅니다.\n2. 센 수량을 넣고 저장합니다.\n3. 수량이 다르다고 나오면 한 번 더 셉니다.',[]],['표준작업서','(예시) 공구함 정리 기준','공구 모양대로 만든 자리에 놓고, 퇴근 전에 빈자리를 확인합니다.',['tool0','tool1']]].forEach(function(x){
      run('addLibrary',T.admin,{category:x[0],title:x[1],body:x[2],files:x[3].map(function(n,i){ return {name:(x[3].length>1?i?'정리 후':'정리 전':'예시')+'.jpg',mime:'image/jpeg',data:P[n].data}; })}); });
  }

  /* ---------- 따라 하기 연습 (sample.html?learn=…): 누를 곳이 반짝이고, 하면 다음으로 넘어감 ----------
     과제마다 w=[조건, 안내, 누를 곳] 목록에서 지금 맞는 첫 줄을 보여 줌. 누를 곳을 여러 개 적으면 화면에 보이는 첫 번째 */
  var EXA='(예시) A창고', EXB='(예시) B창고';
  function $q(s){ return document.querySelector(s); }
  function val(s){ var e=$q(s); return e?e.value.trim():''; }
  function box1(){ var L=document.querySelectorAll('.modal'); return L[L.length-1]; }
  function csIt(no){ return cs.items.filter(function(y){ return y.no===no; })[0]; }
  function at(no){ var x=csIt(no); return x?x.area.slice(5)+' '+x.slot:''; }
  function it(no){ var x=csIt(no); return x?'[data-ci="'+x.id+'"]':''; }
  function sel(no){ var x=csMv&&csGet(csMv); return !!x&&x.no===no; }
  function rq(no){ var q=(cs.req||[]).filter(function(y){ return y.no===no; })[0]; return q?'[data-rq="'+q.id+'"]':''; }
  function ask(k){ return !!csAsk&&csAsk.k===k; }
  function pick(s){ return !!$q(s+' .on'); }
  function unit(p){ return stk&&stk.cur?stkUnits().filter(function(g){ return g.p===p; })[0]:null; }
  function fkd(id){ return fkDraft[id]||{v:{},pics:[],sign:'',note:''}; }
  function full(d){ return fk.items.every(function(x,i){ return d.v[i]!=null; }); }
  function fkSteps(id,name,bad){ var d=function(){ return fkd(id); }; return [
    [function(){ return !$q('#fkAll'); },name+'를 누르십시오.','[data-fk="'+id+'"]'],
    [function(){ return bad&&d().v[2]!==0; },'3번 항목이 이상하다고 해 보겠습니다. 3번의 「이상」을 누르십시오.','.fk-r[data-i="2"] [data-v="0"]'],
    [function(){ return !full(d()); },bad?'「나머지 모두 정상」을 누르십시오.':'이상이 없으면 「전체 이상 없음」을 누르십시오.','#fkAll'],
    [function(){ return bad&&d().note.trim().length<2; },'무엇이 이상한지 적으십시오. 연습이니 아무 말이나 괜찮습니다.','#fkT'],
    [function(){ return !d().pics.length; },'사진을 넣으십시오. 연습에서는 사진이 저절로 들어갑니다.','.xpick label'],
    [function(){ return !d().sign; },'손가락으로 서명하십시오.','#fkSg .sg'],
    [1,'「점검 등록」을 누르십시오.','#hG']]; }
  function stSteps(p,n,t){ return [
    [function(){ return !$q('#kq0'); },t,['[data-kk][data-kp="'+p+'"]','[data-kf="bad"]','[data-kf="all"]','[data-ks="count"]']],
    [function(){ return val('#kq0')!==n; },'수량 칸에 '+n+'을 적으십시오.','#kq0'],
    [1,'「저장」을 누르십시오.','#kqS']]; }
  var hz0=0, LS={
    csa:{n:'CSA 옮기기',d:'자리 옮기기, 바꾸기, 되돌리기',r:'csa',q:[
      {d:function(){ return at('EX102')&&at('EX102')!=='A창고 A2'; },w:[[function(){ return sel('EX102'); },'초록색 「여기」 중 아무 데나 누르십시오.','[data-ce="E3"]'],[1,'EX102를 옮겨 보겠습니다. 반짝이는 EX102를 누르십시오.',function(){ return it('EX102'); }]]},
      {d:function(){ return at('EX105')==='A창고 D1'&&at('EX113')==='A창고 B1'; },w:[[function(){ return ask('swap'); },'「자리 바꾸기」를 누르십시오.','#ezY'],[function(){ return sel('EX105'); },'이번에는 EX113을 누르십시오.',function(){ return it('EX113'); }],[1,'두 대의 자리를 바꿔 보겠습니다. EX105를 누르십시오.',function(){ return it('EX105'); }]]},
      {d:function(){ return at('EX109')==='A창고 C2'; },w:[[function(){ return csAsk&&csAsk.slot==='C2'; },'「아래 4대를 위로」를 누르십시오.','#ezU'],[1,'줄 가운데가 비었습니다. 빈칸 C2를 누르십시오.','[data-ce="C2"]']]},
      {d:function(){ return /^B창고/.test(at('EX101')); },w:[[function(){ return !sel('EX101'); },'다른 창고로 보내 보겠습니다. EX101을 누르십시오.',function(){ return it('EX101'); }],[function(){ return csArea===EXA; },'「다른 창고」를 누르십시오.','#ezA'],[function(){ return !csArea; },'「B창고」를 누르십시오.','[data-ca="'+EXB+'"]'],[1,'초록색 「여기」 중 아무 데나 누르십시오.','[data-ce="C2"]']]},
      {d:function(){ return /^A창고/.test(at('EX101')); },w:[[1,'잘못 옮겼다고 해 보겠습니다. 「되돌리기」를 누르십시오.','#ezB']]}]},
    find:{n:'CSA 찾기와 새로 등록',d:'번호 검색, 새 CSA, 상태 변경',r:'csa',q:[
      {d:function(){ return csArea===EXB&&/117/.test(csF); },a:function(){ csF=''; csDraw(); },w:[[function(){ return csF!=='117'; },'EX117이 어디 있는지 찾아보겠습니다. 번호 찾기 칸에 117을 적으십시오.','#csFq'],[1,'다른 창고에 있습니다. 「보기」를 누르십시오.','[data-fg]']]},
      {d:function(){ return !!csIt('K200'); },w:[[function(){ return !$q('#cfN')&&ask('gap'); },'「새 CSA 등록」을 누르십시오.','#ezW'],[function(){ return !$q('#cfN'); },'EX117이 있는 B창고로 왔습니다. 이번에는 새 CSA를 등록하겠습니다. 빈칸을 누르십시오.','[data-ce="E2"]'],[function(){ return val('#cfN')!=='200'; },'CSA 번호 200을 적으십시오. 앞의 K는 저절로 붙습니다.','#cfN'],[function(){ return !pick('#cfS'); },'상태를 하나 고르십시오.','#cfS button'],[1,'「저장」을 누르십시오.','#hG']]},
      {d:function(){ var x=csIt('K200'); return x&&x.st==='수리 필요'; },w:[[function(){ return sel('K200'); },'「하차·상태·기타」를 누르십시오.','#ezO'],[function(){ return !!$q('#ciS'); },'「상태 변경」을 누르십시오.','#ciS'],[function(){ return !$q('#cfS'); },'방금 등록한 K200의 상태를 바꿔 보겠습니다. K200을 누르십시오.',function(){ return it('K200'); }],[function(){ var e=$q('#cfS .on'); return !e||e.dataset.v!=='수리 필요'; },'「수리 필요」를 누르십시오.','#cfS [data-v="수리 필요"]'],[1,'「저장」을 누르십시오.','#hG']]}]},
    req:{n:'CSA 작업 요청',d:'공정에서 회수해 하차, 빈 Cart에 상차',r:'csa',q:[
      {d:function(){ return !!csIt('EX201'); },w:[[function(){ return !!$q('[data-rp]'); },'「하차할 자리 고르기」를 누르십시오.','[data-rp]'],[function(){ return !csPre&&!$q('#cfN'); },'1공정에서 EX201을 회수해 왔습니다. 작업 요청에서 EX201을 누르십시오.',function(){ return rq('EX201'); }],[function(){ return !csArea; },'빈칸이 많은 「B창고」를 누르십시오.','[data-ca="'+EXB+'"]'],[function(){ return !$q('#cfN'); },'내려놓은 자리를 누르십시오.','[data-ce="C2"]'],[function(){ return !pick('#cfS'); },'번호는 적혀 있습니다. 상태만 하나 고르십시오.','#cfS button'],[1,'「저장」을 누르십시오.','#hG']]},
      {d:function(){ return !csIt('EX103'); },w:[[function(){ return !!$q('[data-rd]'); },'「공정 불출」을 누르십시오.','[data-rd]'],[function(){ return !!box1(); },'보낼 곳은 요청한 공정으로 적혀 있습니다. 「불출」을 누르십시오.','#hG'],[function(){ return !!csArea; },'하차했습니다. 이제 빈 Cart에 상차하겠습니다. 「‹」를 눌러 돌아가십시오.','#csB'],[1,'1공정이 달라고 한 EX103을 누르십시오.',function(){ return rq('EX103'); }]]}]},
    fork:{n:'지게차 점검',d:'이상 없을 때, 이상 있을 때',r:'fork',q:[
      {d:function(){ return fk&&!!fkOn({id:'2'},fk.day); },w:fkSteps('2','2호기',false)},
      {d:function(){ return fk&&!!fkOn({id:'4'},fk.day); },w:fkSteps('4','이번에는 이상이 있을 때입니다. 4호기',true)}]},
    stock:{n:'재고실사',d:'수량 입력, 다를 때 다시 세기',r:'stock',q:[
      {d:function(){ var g=unit('EX-1009'); return g&&g.chk==='ok'; },w:stSteps('EX-1009','10','EX-1009를 세어 보니 10개입니다. EX-1009를 누르십시오.')},
      {d:function(){ var g=unit('EX-1011'); return g&&g.chk; },w:stSteps('EX-1011','9','맞으면 초록색이 됩니다. 이번에는 잘못 세어 보겠습니다. EX-1011을 누르십시오.')},
      {d:function(){ var g=unit('EX-1011'); return g&&g.chk==='ok'; },w:stSteps('EX-1011','10','수량이 다르면 노란색이 됩니다. 다시 세러 갑니다. EX-1011을 누르십시오.')}]},
    hazard:{n:'현장 등록',d:'위험한 곳 등록, 조치 완료',r:'hazard',q:[
      {d:function(){ return hz&&hz0&&hz.items.length>hz0; },w:[[function(){ return !$q('#hI'); },'위험한 곳을 찾았습니다. 「잠재위험 등록」을 누르십시오.','#hzNew'],[function(){ return !$q('.xsel .xs-it img'); },'사진을 넣으십시오. 연습에서는 사진이 저절로 들어갑니다.','.xpick label'],[function(){ return !pick('#hA'); },'어느 공정인지 고르십시오.','#hA button'],[function(){ return !pick('#hK'); },'어떤 위험인지 고르십시오.','#hK button'],[function(){ return val('#hI').length<2; },'무엇이 문제인지 적으십시오. 연습이니 아무 말이나 괜찮습니다.','#hI'],[function(){ return val('#hW').length<2; },'왜 위험한지 적으십시오.','#hW'],[1,'「등록」을 누르십시오.','#hG']]},
      {d:function(){ return hz&&hz0&&hz.items.length>hz0&&hz.items.filter(function(x){ return !x.done&&(x.type||'H')==='H'; }).length<hzo; },w:[[function(){ return !!$q('#hC')&&!$q('.xsel .xs-it img'); },'고친 뒤의 사진을 넣으십시오.','.xpick label'],[function(){ return !!$q('#hC')&&val('#hC').length<2; },'어떻게 고쳤는지 적으십시오.','#hC'],[function(){ return !!$q('#hC'); },'「조치 완료」를 누르십시오.','#hG'],[function(){ return !!hzOpen; },'「조치 완료 등록」을 누르십시오.','#hzDone'],[1,'등록했습니다. 위험한 곳을 고쳤다고 해 보겠습니다. 방금 올린 것을 누르십시오.','[data-hz]']]}]},
    parts:{n:'자재 찾기',d:'품번이나 품명으로 위치 찾기',r:'parts',q:[
      {d:function(){ return !!box1()&&/필터/.test(box1().textContent); },w:[[function(){ return ptQ!=='필터'; },'필터가 어디 있는지 찾아보겠습니다. 검색 칸에 필터라고 적으십시오.','#ptQ'],[1,'찾은 자재를 누르면 위치와 사진이 나옵니다.','[data-pp]']]},
      {d:function(){ return !box1(); },w:[[1,'위치를 확인했으면 「닫기」를 누르십시오.','#ptX']]}]}
  }, LO=['csa','find','req','fork','stock','hazard','parts'], hzo=0;
  function dn(){ try{ return (localStorage.getItem('learn_done')||'').split(','); }catch(e){ return []; } }
  function menu(){
    var D1=dn(), c=LO.filter(function(k){ return D1.indexOf(k)>=0; }).length, e=document.createElement('div'); e.id='lrn';
    e.innerHTML='<div class="lr-h"><a href="work.html" aria-label="앱으로 돌아가기">×</a><h1>사용법 연습</h1><p>반짝이는 곳만 따라 누르면 됩니다.<br>연습한 내용은 실제 앱에 저장되지 않습니다.</p><div class="kbar"><i style="width:'+Math.round(c/LO.length*100)+'%"></i></div><small>'+c+' / '+LO.length+' 마침</small></div>'+LO.map(function(k,i){ var ok=D1.indexOf(k)>=0; return '<a class="lr-i'+(ok?' ok':'')+'" href="sample.html?learn='+k+'"><em>'+(ok?'✓':i+1)+'</em><span><b>'+LS[k].n+'</b><small>'+LS[k].d+'</small></span><i>'+(ok?'다시 하기':'시작')+'</i></a>'; }).join('');
    document.body.appendChild(e); document.title='사용법 연습'; ['loginView','loading'].forEach(function(x){ document.getElementById(x).classList.add('hidden'); });
  }
  function ez(){
    var L=LS[LQ], qi=0, last=0, pe=null, over=false, b=document.createElement('div'); b.id='smBar'; b.className='q'; b.innerHTML='<div><b></b><a href="sample.html?learn=1">목록</a></div><p></p>'; document.body.insertBefore(b,document.body.firstChild); document.body.classList.add('lrn');
    var size=function(){ document.documentElement.style.setProperty('--lb',b.offsetHeight+'px'); }, T=b.querySelector('b'), X=b.querySelector('p');
    (function w(){ if(D&&route&&route!=='none'){ go(L.r); if(L.r==='csa'&&LQ!=='req'){ csArea=EXA; if(cs) csDraw(); } } else setTimeout(w,80); })();
    document.addEventListener('input',function(){ last=Date.now(); },true);
    /* 연습에서는 사진기 대신 예시 사진을 넣음 */
    document.addEventListener('click',function(e){ var l=e.target.closest&&e.target.closest('.xpick label'), f=l&&l.querySelector('input'); if(!f) return; e.preventDefault(); e.stopPropagation(); fetch('sample/'+(LQ==='fork'?'fork0':$q('#hC')?'leak1':'leak0')+'.jpg').then(function(r){ return r.blob(); }).then(function(z){ var d=new DataTransfer(); d.items.add(new File([z],'a.jpg',{type:'image/jpeg'})); f.files=d.files; f.dispatchEvent(new Event('change')); }); },true);
    var see=function(s){ var R=box1()||document, A=[].concat(typeof s==='function'?s():s); for(var i=0;i<A.length;i++){ if(!A[i]) continue; var e=[].filter.call(R.querySelectorAll(A[i]),function(x){ return !x.closest('#smBar')&&x.getBoundingClientRect().width>0; })[0]; if(e) return e; } return null; };
    var end=function(){ over=true; try{ var a=dn().filter(Boolean); if(a.indexOf(LQ)<0) a.push(LQ); localStorage.setItem('learn_done',a.join(',')); }catch(e){}
      var oi=LO.indexOf(LQ), nx=LO.slice(oi+1).concat(LO.slice(0,oi)).filter(function(k){ return dn().indexOf(k)<0; })[0]; setTimeout(function(){ document.querySelectorAll('.modal').forEach(function(m){ m.remove(); }); modal('<div class="lr-e"><em>✓</em><h2>잘하셨습니다</h2><p>'+(nx?'「'+L.n+'」 연습을 마쳤습니다.':'모든 연습을 마쳤습니다. 이제 실제 앱에서 그대로 하시면 됩니다.')+'</p><a class="btn full" href="'+(nx?'sample.html?learn='+nx:'work.html')+'">'+(nx?'다음 연습: '+LS[nx].n:'앱으로 돌아가기')+'</a><a class="btn ghost full" href="sample.html?learn=1">목록으로</a><a class="btn ghost full" href="sample.html?learn='+LQ+'">다시 하기</a></div>',{nox:true,locked:true}); },700); };
    setInterval(function(){
      if(over||Date.now()-last<900||typeof cs==='undefined') return; var ready=L.r==='csa'?cs&&cs.items:L.r==='fork'?fk&&fk.forks:L.r==='stock'?stk&&stk.cur:L.r==='hazard'?hz&&hz.items:parts; if(!ready) return;
      if(L.r==='hazard'&&!hz0){ hz0=hz.items.length; hzo=hz.items.filter(function(x){ return !x.done&&(x.type||'H')==='H'; }).length+1; }
      while(L.q[qi]&&L.q[qi].d()){ if(L.q[qi].a) L.q[qi].a(); qi++; }
      var q=L.q[qi], h=L.n+(q?' '+(qi+1)+' / '+L.q.length:' 끝'), s=q&&q.w.filter(function(z){ return z[0]===1||z[0](); })[0], t=q?s[1]:'잘하셨습니다.', e=q&&see(s[2]);
      /* 다른 메뉴나 창으로 빠졌으면 돌아올 길을 알려 줌 */
      if(q&&!e){ if(box1()){ e=see(['#hX','#kqX','[data-close]','.mx']); t=e?'다른 창이 열렸습니다. 창을 닫으십시오.':t; } else if(route!==L.r){ t='「'+({csa:'CSA',fork:'지게차',stock:'재고실사',hazard:'현장 등록',parts:'자재 찾기'})[L.r]+'」 화면으로 돌아갑니다.'; go(L.r); } else if(L.r==='csa'&&LQ!=='req'&&!csArea&&!csMv){ csArea=EXA; csDraw(); } else if(L.r==='csa'&&csArea&&!csMv&&!csPre){ e=$q('#csB'); t='이 창고가 아닙니다. 「‹」를 눌러 돌아가십시오.'; } }
      if(T.textContent!==h) T.textContent=h; if(X.textContent!==t){ X.textContent=t; size(); }
      document.querySelectorAll('.eztip').forEach(function(x){ if(x!==e) x.classList.remove('eztip'); });
      if(e){ e.classList.add('eztip'); if(e!==pe){ var k=e.getBoundingClientRect(), fix=e.closest('.acts'); if(k.top<b.offsetHeight+8||k.bottom>innerHeight-(box1()?(fix?0:76):84)) e.scrollIntoView({block:'center',behavior:'smooth'}); } } pe=e;
      if(!q) end();
    },200); size(); addEventListener('resize',size);
  }

  /* ---------- 화면 위쪽 안내와 역할 바꾸기 ---------- */
  var role='staff';
  function bar(){ var b=document.createElement('div'); b.id='smBar'; b.innerHTML='<div><b>예시 화면</b><span>실제 앱에는 저장되지 않습니다.</span></div><div class="sm-r"><button type="button" data-as="staff">직원</button><button type="button" data-as="admin">관리자</button></div>'; document.body.insertBefore(b,document.body.firstChild);
    b.querySelectorAll('[data-as]').forEach(function(q){ q.onclick=function(){ as(q.dataset.as); }; }); mark(); }
  function mark(){ document.querySelectorAll('#smBar [data-as]').forEach(function(q){ q.classList.toggle('on',q.dataset.as===role); q.setAttribute('aria-pressed',q.dataset.as===role); }); }
  function as(r){ document.querySelectorAll('.modal').forEach(function(m){ m.remove(); }); window.logout(); role=r; setTimeout(function(){ token=login(r); S.sstore.setItem(TOKEN_KEY,token); enter(); window.scrollTo(0,0); },120); mark(); }
  function guide(){ modal('<h2>직원용 앱 예시</h2><ol class="kf-o"><li><b>CSA</b>: 창고에서 CSA를 누르고 놓을 자리를 누르면 옮겨집니다. 새 CSA는 빈칸을 눌러 등록합니다.</li><li><b>재고실사</b>: 남은 품목은 모두 10개로 정해 두었습니다. 10을 넣으면 초록색, 다른 수를 넣으면 노란색으로 바뀝니다.</li><li><b>지게차</b>: 2호기를 눌러 항목마다 정상 또는 이상을 고릅니다. <b>월별 기록</b>에서 지난 점검을 볼 수 있습니다.</li><li><b>현장 등록</b>: 사진을 찍어 등록하면 이번 달 건수가 늘어납니다.</li><li>위쪽의 <b>관리자</b>를 누르면 방금 넣은 내용을 관리자 화면으로 볼 수 있습니다. <b>지게차</b>에서 3호기 이상을 확인해 보십시오.</li></ol><p class="kinfo">새로고침하면 처음 상태로 돌아갑니다.</p><div class="acts"><button class="btn" data-close>시작</button></div>'); }

  if(LQ&&!LS[LQ]){ menu(); return; }
  var imgs=['fork','leak','hit','tool','aisle','label'].reduce(function(a,n){ return a.concat(n+'0',n+'1'); },[]).concat(['bolt','washer','gasket','clamp','conn','bracket','hose','filter'].map(function(n){ return 'p_'+n; }));
  Promise.all([fetch('apps-script/Code.gs').then(function(r){ if(!r.ok) throw new Error('Code.gs'); return r.text(); })].concat(imgs.map(pic))).then(function(L){
    var names=Object.keys(G); server=new Function(names.join(','),L[0]+'\nreturn {doPost:doPost,setup:setup};').apply(null,names.map(function(k){ return G[k]; }));
    var P={}; L.slice(1).forEach(function(x){ P[x[0]]=x[1]; });
    sheets['팀소개']=mkSheet('팀소개',[['항목','내용'],['회사명','(주)광진티엘에스'],['팀명','익산 퓨얼셀팀'],['한줄소개','예시 화면']]);
    sheets['사용자']=mkSheet('사용자',[['사번','비밀번호','이름','권한','상태','소속','가입일','최근 로그인'],[ID.admin,'start','관리자','관리자','승인','','',''],[ID.staff,'start','직원05','직원','승인','','',''],[ID.other,'start','직원08','직원','승인','','','']]);
    sheets['KPI']=mkSheet('KPI',[['분야','지표','단위','방향','월목표','평가 기준'],['안전(S)','잠재위험·아차사고 발굴','건','↑',3,''],['안전(S)','3정5S 활동','건','↑',3,''],['정확(Q)','오불출·납입이상','건','↓',2,'']]);
    server.setup(); Object.keys(ID).forEach(function(k){ var t=run('login',ID[k],'start').token; run('changePassword',t,'start','sample'); login(k); });
    seed(P); S.sstore.setItem('team_site_token',login(role));
    var s=document.createElement('script'); s.src=S.app; s.onload=function(){ if(EZ) ez(); else { bar(); guide(); } }; s.onerror=fail; document.body.appendChild(s);
  }).catch(fail);
  function fail(e){ console.error(e); var l=document.getElementById('loading'); l.textContent='예시 화면을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주십시오.'; l.classList.remove('hidden'); }
  document.getElementById('loginView').classList.add('hidden'); document.getElementById('loading').classList.remove('hidden');
})();
